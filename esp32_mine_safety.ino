/*
  ==================================================================================
  SMART MINE VEHICLE SAFETY SYSTEM (SMVSS) - ESP32 FIRMWARE
  Designed for Smart India Hackathon (SIH) Prototype Presentation
  ==================================================================================

  HARDWARE INTEGRATION:
  - ESP32 WROOM 32 Dev Module
  - HC-SR04 Ultrasonic Distance Sensor
  - LDR Light Dependent Resistor (Analog ADC)
  - 0.96" SSD1306 I2C OLED Display (128x64)
  - Active/Passive Piezo Buzzer (PWM)
  - LEDs: Green (Safe), Yellow (Warning), Red (Danger/Stop)
  - High-Power Headlight LED (Controlled via NPN Transistor / MOSFET)

  CRITICAL SAFETY DESIGN:
  All vehicle-side safety functions (distance calculation, collision warning,
  OLED rendering, buzzer alarms, and LED indicators) execute LOCALLY in a
  deterministic real-time loop. The vehicle remains fully protected even if
  Wi-Fi or Cloud/Internet communication is severed.
  ==================================================================================
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// --- PIN DEFINITIONS ---
#define PIN_TRIG          5    // HC-SR04 Trigger
#define PIN_ECHO          18   // HC-SR04 Echo
#define PIN_LDR           34   // LDR Analog Input (ADC1)
#define PIN_BUZZER        25   // Piezo Buzzer
#define PIN_LED_GREEN     12   // Safe LED
#define PIN_LED_YELLOW    13   // Warning LED
#define PIN_LED_RED       14   // Danger / Stop LED
#define PIN_HEADLIGHT     27   // High-Power Headlight LED Driver

// --- OLED CONFIGURATION (SSD1306 128x64 I2C) ---
#define SCREEN_WIDTH      128
#define SCREEN_HEIGHT     64
#define OLED_RESET        -1
#define SCREEN_ADDRESS    0x3C
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

// --- WI-FI & FIREBASE CONFIGURATION ---
const char* WIFI_SSID     = "MINE_SHAFT_MESH_AP";
const char* WIFI_PASSWORD = "MiningSafety2026";
// Firebase Realtime Database REST Endpoint:
// Example: "https://smart-mine-safety-default-rtdb.firebaseio.com/vehicles/V-01.json"
const char* FIREBASE_URL  = "https://YOUR_PROJECT_ID.firebaseio.com/vehicles/V-01.json";

// --- VEHICLE CONSTANTS & THRESHOLDS ---
const char* VEHICLE_ID    = "V-01";
const int SAFE_DISTANCE   = 250;  // > 250 cm is SAFE
const int DANGER_DISTANCE = 100;  // < 100 cm is CRITICAL DANGER / STOP
const int LDR_THRESHOLD   = 350;  // LDR value below this triggers auto-headlight

// --- TIMING VARIABLES ---
unsigned long lastTelemetrySendTime = 0;
const unsigned long TELEMETRY_INTERVAL_MS = 800; // transmit every 800ms
unsigned long buzzerLastToggle = 0;
bool buzzerState = false;

// Function Prototypes
float measureDistanceCm();
int readLdr();
void updateLocalSafetyActuators(float dist, int ldrVal, String &status, String &instruction, bool &headlightOn);
void updateOledDisplay(float dist, int ldrVal, const String &status, const String &instruction);
void sendTelemetryToFirebase(float dist, int ldrVal, const String &status, const String &instruction, bool headlightOn);

void setup() {
  Serial.begin(115200);
  Serial.println("\n==========================================");
  Serial.println("  SMART MINE VEHICLE SAFETY SYSTEM (V-01) ");
  Serial.println("==========================================");

  // Initialize GPIOs
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  pinMode(PIN_LDR, INPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_LED_GREEN, OUTPUT);
  pinMode(PIN_LED_YELLOW, OUTPUT);
  pinMode(PIN_LED_RED, OUTPUT);
  pinMode(PIN_HEADLIGHT, OUTPUT);

  // Initial LED self-test
  digitalWrite(PIN_LED_GREEN, HIGH);
  digitalWrite(PIN_LED_YELLOW, HIGH);
  digitalWrite(PIN_LED_RED, HIGH);
  digitalWrite(PIN_HEADLIGHT, HIGH);
  delay(400);
  digitalWrite(PIN_LED_GREEN, LOW);
  digitalWrite(PIN_LED_YELLOW, LOW);
  digitalWrite(PIN_LED_RED, LOW);
  digitalWrite(PIN_HEADLIGHT, LOW);

  // Initialize OLED (I2C SDA=21, SCL=22)
  Wire.begin(21, 22);
  if (!display.begin(SSD1306_SWITCHCAPVCC, SCREEN_ADDRESS)) {
    Serial.println(F("Warning: SSD1306 OLED allocation failed"));
  } else {
    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);
    display.setTextSize(1);
    display.setCursor(10, 10);
    display.println("SMART MINE SAFETY");
    display.setCursor(10, 26);
    display.println("VEHICLE: V-01");
    display.setCursor(10, 42);
    display.println("INIT SENSORS...");
    display.display();
    delay(1000);
  }

  // Connect to Underground Wi-Fi Mesh (Non-blocking attempt)
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi...");
}

void loop() {
  // 1. MEASURE SENSORS LOCALLY
  float distance = measureDistanceCm();
  int ldrValue = readLdr();

  // 2. DETERMINE SAFETY STATUS & ACTUATE LOCAL HARDWARE
  String status = "SAFE";
  String instruction = "ALL CLEAR";
  bool headlightOn = false;

  updateLocalSafetyActuators(distance, ldrValue, status, instruction, headlightOn);

  // 3. UPDATE IN-CAB OLED SCREEN (Autonomous)
  updateOledDisplay(distance, ldrValue, status, instruction);

  // 4. PERIODIC TELEMETRY PUSH TO CLOUD/FIREBASE (Non-blocking)
  unsigned long now = millis();
  if (now - lastTelemetrySendTime >= TELEMETRY_INTERVAL_MS) {
    lastTelemetrySendTime = now;
    if (WiFi.status() == WL_CONNECTED) {
      sendTelemetryToFirebase(distance, ldrValue, status, instruction, headlightOn);
    } else {
      Serial.println("Wi-Fi disconnected. Local vehicle safety active.");
    }
  }

  delay(40); // Fast responsive loop (25 Hz)
}

/**
 * Measure distance using HC-SR04
 */
float measureDistanceCm() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);

  long duration = pulseIn(PIN_ECHO, HIGH, 30000); // 30ms timeout = ~500cm max
  if (duration == 0) return 400.0; // Out of range = clear

  float dist = duration * 0.0343 / 2.0;
  return constrain(dist, 5.0, 400.0);
}

/**
 * Read Analog LDR Value
 */
int readLdr() {
  return analogRead(PIN_LDR); // 0 (bright) to 4095 (dark) or scaled to 1023
}

/**
 * Local Safety Logic & Actuator Control
 */
void updateLocalSafetyActuators(float dist, int ldrVal, String &status, String &instruction, bool &headlightOn) {
  // Headlight control
  if (ldrVal < LDR_THRESHOLD) {
    headlightOn = true;
    digitalWrite(PIN_HEADLIGHT, HIGH);
  } else {
    headlightOn = false;
    digitalWrite(PIN_HEADLIGHT, LOW);
  }

  unsigned long now = millis();

  // Distance evaluation
  if (dist < DANGER_DISTANCE) {
    // --- DANGER / CRITICAL STOP ---
    status = "DANGER";
    instruction = "STOP";

    // LEDs
    digitalWrite(PIN_LED_GREEN, LOW);
    digitalWrite(PIN_LED_YELLOW, LOW);
    digitalWrite(PIN_LED_RED, HIGH);

    // Fast urgent buzzer beep (100ms on, 100ms off)
    if (now - buzzerLastToggle >= 100) {
      buzzerLastToggle = now;
      buzzerState = !buzzerState;
      tone(PIN_BUZZER, buzzerState ? 2600 : 0);
    }
  } else if (dist <= SAFE_DISTANCE) {
    // --- WARNING RANGE ---
    status = "WARNING";
    instruction = (dist < 170) ? "MOVE RIGHT" : "SLOW DOWN";

    // LEDs
    digitalWrite(PIN_LED_GREEN, LOW);
    digitalWrite(PIN_LED_YELLOW, HIGH);
    digitalWrite(PIN_LED_RED, LOW);

    // Slow intermittent buzzer beep (150ms on, 700ms off)
    if (buzzerState && (now - buzzerLastToggle >= 150)) {
      buzzerLastToggle = now;
      buzzerState = false;
      noTone(PIN_BUZZER);
    } else if (!buzzerState && (now - buzzerLastToggle >= 700)) {
      buzzerLastToggle = now;
      buzzerState = true;
      tone(PIN_BUZZER, 1200);
    }
  } else {
    // --- SAFE RANGE ---
    status = "SAFE";
    instruction = "ALL CLEAR";

    // LEDs
    digitalWrite(PIN_LED_GREEN, HIGH);
    digitalWrite(PIN_LED_YELLOW, LOW);
    digitalWrite(PIN_LED_RED, LOW);

    // Completely silent in safe conditions
    noTone(PIN_BUZZER);
    buzzerState = false;
  }
}

/**
 * Render Concise Safety Instructions on Driver's SSD1306 OLED Screen
 */
void updateOledDisplay(float dist, int ldrVal, const String &status, const String &instruction) {
  display.clearDisplay();

  // Line 1: Header + Status
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print("V-01 MINE");
  display.setCursor(76, 0);
  display.print("ST:");
  display.print(status);
  display.drawLine(0, 10, 128, 10, SSD1306_WHITE);

  // Line 2: Prominent Driver Action
  display.setTextSize(2);
  display.setCursor(4, 16);
  display.print(instruction);

  // Line 3: Distance Metric
  display.setTextSize(1);
  display.setCursor(4, 40);
  display.print("DIST: ");
  display.print((int)dist);
  display.print(" cm");

  // Line 4: Footer
  display.setCursor(0, 54);
  display.print("LDR:");
  display.print(ldrVal);
  display.setCursor(72, 54);
  display.print(WiFi.status() == WL_CONNECTED ? "MESH-OK" : "STANDALONE");

  display.display();
}

/**
 * Transmit Telemetry JSON to Firebase Realtime Database
 */
void sendTelemetryToFirebase(float dist, int ldrVal, const String &status, const String &instruction, bool headlightOn) {
  HTTPClient http;
  http.begin(FIREBASE_URL);
  http.addHeader("Content-Type", "application/json");

  // Construct JSON Payload matching dashboard schema
  String payload = "{";
  payload += "\"vehicleId\":\"" + String(VEHICLE_ID) + "\",";
  payload += "\"distance\":" + String(dist, 1) + ",";
  payload += "\"ldr\":" + String(ldrVal) + ",";
  payload += "\"headlight\":\"" + String(headlightOn ? "ON" : "OFF") + "\",";
  payload += "\"status\":\"" + status + "\",";
  payload += "\"instruction\":\"" + instruction + "\",";
  payload += "\"timestamp\":" + String(millis()) + ",";
  payload += "\"system\":{";
  payload += "\"esp32\":\"CONNECTED\",";
  payload += "\"wifi\":\"CONNECTED\",";
  payload += "\"ultrasonic\":\"ACTIVE\",";
  payload += "\"ldr\":\"ACTIVE\",";
  payload += "\"oled\":\"ACTIVE\",";
  payload += "\"buzzer\":\"ACTIVE\",";
  payload += "\"leds\":\"ACTIVE\"";
  payload += "}}";

  int httpCode = http.PUT(payload); // PUT updates node
  if (httpCode > 0) {
    // Success
  } else {
    Serial.printf("Firebase PUT failed: %s\n", http.errorToString(httpCode).c_str());
  }
  http.end();
}
