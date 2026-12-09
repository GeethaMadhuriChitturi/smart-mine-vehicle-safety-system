# 🦺 Smart Mine Vehicle Safety System (SMVSS)
### Industrial Underground Mine Vehicle Collision Prevention & Real-Time Control Room Platform
**Smart India Hackathon (SIH) Hardware + Software Prototype**

---

## 📌 Executive Summary & Problem Statement

In deep underground mining operations (drift mining, shaft mining, room-and-pillar galleries), heavy haulage vehicles, load-haul-dump (LHD) loaders, and personnel carriers operate in narrow, zero-visibility corridors. These environments suffer from:
1. **Blind curves and tight gallery bottlenecks** leading to vehicle-on-vehicle head-on and rear-end collisions.
2. **Dust plumes, toxic smoke, and pitch-black drifts** that render standard operator vision ineffective.
3. **Severe terrain hazards** including potholes, fractured bedrock verges, and vertical shaft drop-offs.
4. **Communication dead zones** where reliance on centralized servers can cause fatal delays.

The **Smart Mine Vehicle Safety System (SMVSS)** solves these challenges through an edge-computed, vehicle-autonomous safety node paired with an industrial control room web dashboard. The system delivers **instant in-cab driver guidance** (<20ms latency) while streaming situational awareness telemetry to the surface control room.

---

## 🚀 Quick Start (Running the Dashboard)

The web dashboard is completely self-contained with **zero build tools, zero npm dependencies, and zero web-server requirements**.

1. Locate the project folder on your machine:
   ```
   c:\Users\chand\OneDrive\Desktop\smart-mine-safety-dashboard\
   ```
2. Double-click **`index.html`** in any modern web browser (Google Chrome, Microsoft Edge, Firefox, Brave).
3. The dashboard launches immediately in **DEMO / SIMULATION MODE**, with smooth continuous vehicle kinematics, 2D radar visualizer, and live telemetry streaming.

---

## 🏛️ System Architecture: 3-Tier Industrial Design

```
+-------------------------------------------------------------------------+
|                       TIER 1: VEHICLE EDGE LAYER                        |
|  [ESP32 Microcontroller]                                                |
|   ├── HC-SR04 Ultrasonic Sensor (Front Distance Measurement)            |
|   ├── LDR Light Sensor (Tunnel Luminosity ADC)                          |
|   ├── SSD1306 128x64 OLED Display (In-Cab Driver HUD)                   |
|   ├── Active Piezo Buzzer (Driver Acoustic Warning)                     |
|   └── Status Diode LEDs (Green=Safe, Yellow=Warn, Red=Stop, White=Beam) |
+-------------------------------------------------------------------------+
                                   │
              WiFi / ESP-NOW / Firebase REST / WebSocket
                                   │
+-------------------------------------------------------------------------+
|                  TIER 2: COMMUNICATION & FAILSAFE LAYER                 |
|  - Real-Time JSON Telemetry Ingestion (50ms - 200ms)                    |
|  - 5-Second Heartbeat Watchdog Timer                                    |
|  - Autonomous Edge Failsafe: Vehicle remains 100% protected locally     |
|    even if surface network link drops completely!                       |
+-------------------------------------------------------------------------+
                                   │
+-------------------------------------------------------------------------+
|                  TIER 3: SURFACE CONTROL ROOM DASHBOARD                 |
|  - 2D Canvas Haulage Drift Visualizer with Sonar & Radar Waves          |
|  - Context-Aware Evacuation & Driver Safety Action Engine               |
|  - Dual Front & Rear Proximity Telemetry with Hazard Attribution        |
|  - Web Audio Synthesizer Alarm + Visual Soundwave Indicator             |
|  - Web Speech API Real-Time Text-to-Speech Voice Alerts                 |
|  - Rolling 40-Sample Distance/LDR Waveform Strip Chart                  |
|  - Blackbox Event Log with CSV Export & Severity Filters                |
+-------------------------------------------------------------------------+
```

---

## 🔄 Dual Operational Modes (SIH Evaluation Ready)

The system supports seamless toggling between **Demo / Simulation Mode** and **Live Hardware Mode (ESP32)** without refreshing the browser.

### Mode 1: DEMO / SIMULATION MODE
- **Realistic Forward Vehicle Kinematics (SAME ROAD DIRECTION)**:
  - All vehicles in the primary haulage corridor (Drift 4B) follow the realistic rules of underground mine road traffic:
    - **Monitored Vehicle $V-01$**: Center focus vehicle traveling Eastbound ($\rightarrow$).
    - **Front Vehicle $V-02$**: Ahead of $V-01$ traveling in the **SAME forward direction** ($\rightarrow$).
    - **Rear Vehicle $V-03$**: Behind $V-01$ traveling in the **SAME forward direction** ($\rightarrow$).
    - **Zero Head-On Collisions & Zero Visual Overlap**: All vehicles have driver cabs facing forward-right, headlights facing forward-right, and taillights on the rear-left. Clear separation buffers ($26\text{px}$ physical bumper gap) prevent visual collision overlap even at emergency stopping distances ($45\text{ cm}$).
- **Traffic Mode Selector Bar**:
  - `🚗 2-VEHICLE (DEFAULT)`: Clean demonstration focusing strictly on monitored vehicle $V-01$ and front vehicle $V-02$.
  - `➕ ADD REAR (V-03)`: Introduces trailing haul vehicle $V-03$ approaching from behind.
  - `🚚 ADD FLEET`: Activates secondary upper bypass corridor (Drift 4A) fleet traffic ($V-04$, $V-05$).
- **Realistic Driving-Game Underground Mine Visualizer**:
  - **Dynamic Rock Strata**: Jagged bedrock ceiling with hanging yellow ventilation ducting and high-voltage cable trays.
  - **Structural Ground Support**: Heavy steel arch support sets with structural rivets smoothly scrolling past based on vehicle speed.
  - **Underground Illumination**: Caged industrial bulkhead lamps with warm ambient light pools on the drift walls and road.
  - **Textured Road Surface**: Compacted haulage bedrock with aggregate rubble, cat-eye reflectors, and dashed lane markings that curve smoothly when turning.
  - **HUD Sector Badge**: `UNDERGROUND MINE // SECTOR: DRIFT 4B // TUNNEL: T-02 // ROAD: ACTIVE`.
- **Road Hazards & Curvature Simulation**:
  - **Potholes**: Bedrock fracture crater with dark pit and gravel debris. Vehicle automatically decelerates to $8\text{ km/h}$ with floating badge `🕳️ POTHOLE` and voice alert.
  - **Mine Road Turnings**: Road geometry curves left/right with bending lane chevrons (`<<<` or `>>>`). Displays `LEFT TURN // SPEED <15 KM/H` with voice guidance.
- **Dust, Smoke, Air Visibility & Mine Ventilation Simulation**:
  - **Wheel Dust Trails**: Animated particle trails emitted behind rotating tires of moving vehicles.
  - **Atmospheric Smoke Haze**: Rolling semi-transparent smoke overlay across the tunnel gallery.
  - **Live Air Visibility Meter**: `CLEAR` (>80%), `MODERATE` (55-80%), `LOW` (28-55%), `CRITICAL` (<28%).
  - **Ventilation System**: Main fan shaft status (`NORMAL` vs `REDUCED`).
  - **Interactive Controls**: Buttons for Mine Dust (`Low`, `Med`, `High`), Tunnel Smoke (`Clear`, `Mod`, `Heavy`), and Ventilation (`Normal`, `Reduced`).
- **Underground GPS / Mine Positioning Map**:
  - Dedicated blueprint survey CAD panel showing Drift 4B, Drift 4A, and Crosscuts #01 to #05.
  - Real-time animated blips with radar cones and heading arrows.
  - Real-time digital telemetry: Coordinates ($X: 482\text{m}, Y: -120\text{m}$), Level (-350m deep), Sector, Tunnel, Heading, Ground Speed, Distance to Destination ($268\text{m}$ to Face #12).
- **8-Stage Automated Full Mine Safety Demo**:
  - Prominent hero button: **`🎬 ▶ FULL MINE SAFETY DEMO (8-STAGE)`**.
  - Automatically chains: Clear Road $\rightarrow$ Front Approach Warning $\rightarrow$ Emergency Stop $\rightarrow$ Road Clears $\rightarrow$ Pothole Alert $\rightarrow$ Road Turn Curve $\rightarrow$ Smoke & Low Visibility $\rightarrow$ Return to Safe Patrol.
- **Comprehensive Voice Alert Control Console**:
  - **Master Voice Switch (`🔊 VOICE: ON` / `🔇 VOICE: OFF`)**: Instantly toggle text-to-speech engine.
  - **Three Filter Modes**: `All Alerts` (full advisories), `🚨 High Risk Only` (silences routine info, vocalizes only critical collision & emergency stop alerts), and `🔇 Mute All`.
  - **Continuous Volume Slider (`0% - 100%`)**: Fine-tune vocal alert volume for control room environments.
  - **Instant Silence Button (`⏹️ Silence`)**: One-click kill switch for ongoing vocal utterances.
  - **Voice Diagnostic Tester**: Test voice synthesizer and verify browser speech engine.
- **Active Forward Drive Kinematics & Emergency Braking (AEB)**:
  - **Forward Drive Dynamics**: Monitored vehicle $V-01$ actively cruises forward along the mine haulage drift ($18\text{–}22\text{ km/h}$) with rotating tire treads, hub spokes, and trailing wheel dust.
  - **Front Vehicle Collision Rush**: Front vehicle $V-02$ decelerates/rushes into $V-01$'s path ($320\text{ cm} \rightarrow 250\text{ cm} \rightarrow 140\text{ cm} \rightarrow 45\text{ cm}$).
  - **Immediate Emergency Stop (0 km/h)**: At $\le 45\text{ cm}$ (critical high risk), $V-01$ slams on the emergency brakes:
    - Speed drops to `0 km/h` immediately.
    - Wheels freeze, and dark tire rubber skid marks ($46\text{px}$) with friction smoke appear on the road surface.
    - High-intensity red glowing brake lights flare (`shadowBlur = 22`).
    - Action displays `🛑 STOP (EMERGENCY BRAKE ENGAGED)`.
    - Buffer of $45\text{ cm}$ ($26\text{px}$) preserved with **ZERO vehicle overlap**.
- **Transport Controls**:
  - **PLAY**: Resumes continuous patrol and vehicle approach cycles.
  - **PAUSE**: Freezes vehicle motion in place for close inspection of radar waves and telemetry cards.
  - **RESET**: Restores all vehicles to their safe home coordinates ($320\text{ cm}$ front, $350\text{ cm}$ rear).
  - **💥 FRONT VEHICLE RUSH & EMERGENCY BRAKE DEMO**: Hero demonstration of forward driving $\rightarrow$ rapid front vehicle approach $\rightarrow$ critical collision alarm $\rightarrow$ automatic emergency stop (`0 km/h`).
- **Judge Presentation Presets**:
  - `🎬 Full Safety Demo`: 8-stage comprehensive automated safety showcase.
  - `💥 FRONT VEHICLE RUSH DEMO`: Dynamic front vehicle approach $\rightarrow$ auto-halt at $45\text{ cm}$ (`0 km/h`).
  - `🟢 Safe Patrol`: Vehicle clearances $>280\text{ cm}$, clear corridor, forward drive.
  - `🔴 Front Vehicle Rush`: Front vehicle $V-02$ rushes in $\rightarrow$ triggers **STOP IMMEDIATELY**, red corridor, critical siren, and voice warning.
  - `🟡 Rear Approach`: Rear vehicle $V-03$ closes in $\rightarrow$ rear collision warning.
  - `⚠️ Multi-Conflict`: Simultaneous threat with Front vehicle + Rear vehicle.
  - `🕳️ Pothole`: Bedrock crater $\rightarrow$ slows to $8\text{ km/h}$, voice alert.
  - `🔄 Road Turn`: Left curve ahead $\rightarrow$ speed $<15\text{ km/h}$, voice alert.
  - `💡 Dark Shaft`: LDR drops to $65\text{ ADC}$ $\rightarrow$ triggers vehicle headlights (Auto ON).
  - `🌫️ Smoke / Dust`: Low visibility hazard $\rightarrow$ speed reduction alert.
  - `🔌 ESP32 Disconnect`: Simulates communication drop, tripping `🔴 ESP32 CONNECTION LOST` banner.

### Mode 2: LIVE HARDWARE MODE (ESP32)
- Ingests physical sensor data from the ESP32 breadboard via Firebase Realtime Database.
- Live distance from the HC-SR04 ultrasonic sensor and light level from the LDR reflect immediately on the gauge, strip chart, and 2D canvas.
- **Watchdog Failsafe**: If no telemetry packet is received for $> 5$ seconds, the dashboard flags **`🔴 ESP32 CONNECTION LOST`**, latches the last received sensor values, and sounds a voice warning.

---

## 📏 Dynamic Proximity Thresholds & Dual Distance Tracking

The system enforces strict, deterministic collision risk thresholds:

| Hazard Zone | Proximity Range | Visual Theme | Hardware LED | Buzzer Cadence | Default Driver Instruction |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SAFE** | $> 250\text{ cm}$ | Emerald Green | Green ON | Silent (Off) | `SAFE` (Maintain Speed) |
| **WARNING** | $100 - 250\text{ cm}$ | Amber Yellow | Yellow ON | Slow Beep (1.2 Hz) | `MOVE LEFT` / `MOVE RIGHT` / `SLOW DOWN` |
| **DANGER** | $< 100\text{ cm}$ | Crimson Red | Red ON | Rapid Beep (4.0 Hz) | `STOP` |
| **CRITICAL** | $\le 45\text{ cm}$ | Pulsing Dark Red | Red Strobe | Urgent Dual Siren (880/660 Hz) | `STOP IMMEDIATELY` |

### Dual Front & Rear Distance Telemetry Strip
Directly beneath the radial distance gauge, two dedicated mini-cards display:
- **FRONT SENSOR (HC-SR04)**: Real-time forward distance, severity tag, and target vehicle identification (e.g. `V-02 Ahead`).
- **REAR SENSOR (RADAR)**: Real-time trailing distance, severity tag, and target vehicle identification (e.g. `V-03 Behind`).
- **Hazard Attribution**: The Primary Alert card prominently displays which specific vehicle caused the alert (e.g., `Vehicle V-02 Ahead (68 cm)` or `Vehicle V-03 Behind (85 cm)`).

---

## 🧠 Context-Aware Safety Actions (Corridor Clearance Rule)

Unlike naive obstacle detectors that blindly instruct drivers to steer sideways, SMVSS checks surrounding lateral corridors before giving evasive instructions:

1. **Front Warning ($100 - 250\text{ cm}$)**:
   - If `Left Corridor` is **SAFE** ($>250\text{ cm}$) and no road edge is detected $\rightarrow$ Instruct **`MOVE LEFT`** (🟢 Left Passing Bay Clear).
   - Else if `Right Corridor` is **SAFE** ($>250\text{ cm}$) $\rightarrow$ Instruct **`MOVE RIGHT`** (🟢 Right Passing Bay Clear).
   - If **BOTH** lateral corridors are occupied or obstructed $\rightarrow$ Instruct **`STOP`** (🛑 Lateral Lanes Blocked).
2. **Critical Proximity ($\le 45\text{ cm}$) or Danger ($< 100\text{ cm}$)**:
   - Regardless of lateral clearance, immediate instruction is **`STOP`** to prevent catastrophic impact.
3. **Terrain & Environmental Overrides**:
   - Pothole / Uneven Bedrock $\rightarrow$ **`SLOW DOWN`**
   - Road Edge Verge $\rightarrow$ **`STEER CENTER`**
   - Shaft Perimeter Drop-Off $\rightarrow$ **`STOP IMMEDIATELY`**

---

## 📡 2D Underground Mine Visualizer (Radar & Sonar)

The Center Visualizer renders a cross-section of the underground haulage gallery:
- **Monitored Vehicle ($V-01$)**: Highlighted with an amber body, glowing safety halo, headlights, and a `"MONITORED VEHICLE"` overhead badge.
- **Fleet Vehicles ($V-02$ to $V-05$)**: Rendered with steel hulls, roof beacon lights, vehicle ID tags, and forward velocity arrows.
- **Front Ultrasonic Sonar Cone**: Radiates an arc of ultrasonic wave rings forward from $V-01$.
- **Rear Radar Wave Field**: Emits wide radar waves backward to detect tailgating haul trucks.
- **Collision Reflection Rings**: When a sonar or radar wave strikes an approaching vehicle's hull, pulsating yellow and red contact rings expand at the impact point.
- **Atmospheric Particle Engine**: Simulates mine ventilation airflow with drifting bedrock dust motes and smoke haze.

---

## 🔊 Acoustic & Voice Alert Systems

### 1. Web Audio Synthesizer Alarm + Visual Soundwave Indicator
- Implements a hardware-free Web Audio API buzzer emulator:
  - **SAFE**: Silent.
  - **WARNING**: Steady 600 Hz beep pulse at 1.2 Hz.
  - **DANGER**: Rapid 800 Hz alarm beeps at 4.0 Hz.
  - **CRITICAL**: Urgent alternating dual-frequency industrial siren (880 Hz / 660 Hz).
- **Visual Soundwave Badge (`#visualBuzzerPill`)**:
  - Four animated equalizer bars in the header and system status bar that dance when the buzzer is sounding.
  - In **Live Mode**, explicitly indicates: `HARDWARE ACTIVE (GPIO 25)`.

### 2. Web Speech API Voice Alerts
- Real-time spoken safety announcements with an anti-spam **7-second debounce cooldown**:
  - *"Warning: Front vehicle V-02 detected 185 centimeters ahead. Instruction: Move Left."*
  - *"Danger! Danger! Monitored vehicle V-01. Vehicle V-02 Ahead (42 cm). Immediate instruction: Stop!"*
  - *"Warning! Control room communication lost with ESP32 edge node V-01. Displaying last cached telemetry."*
- Includes a dedicated **TEST VOICE ALERT** button in the top toolbar.

---

## 💡 LDR Optical Sensor & Automatic Headlights

- **Tunnel Lighting Rating**:
  - `> 380 ADC`: Normal Mine Lighting (Headlights OFF).
  - `150 - 380 ADC`: Low-Light Drift Gallery (Headlights AUTO-ON).
  - `< 150 ADC`: Critical Darkness / Unlit Shaft (Headlights High-Beam).
- **Headlight Modes**:
  - **AUTO**: Headlights trigger automatically when LDR drops below the configurable threshold.
  - **ON**: Manual override to force vehicle headlights ON.
  - **OFF**: Manual override to force vehicle headlights OFF.
- **Visual Canvas Feedback**: Headlight beams illuminate the road ahead on the 2D canvas, cutting through dust particles.

---

## 🔌 Complete Hardware Pinouts & Wiring (ESP32 Prototype)

The production Arduino sketch is included in **`esp32_firmware/esp32_mine_safety.ino`**.

| Component | ESP32 GPIO Pin | Function | Electrical Details |
| :--- | :--- | :--- | :--- |
| **HC-SR04 Trigger** | `GPIO 5` | Ultrasonic Sonar Trigger | Direct 3.3V Output |
| **HC-SR04 Echo** | `GPIO 18` | Ultrasonic Echo Receiver | Voltage divider (5V $\rightarrow$ 3.3V safe) |
| **LDR Sensor** | `GPIO 34` | Optical Tunnel Light (ADC1) | Voltage divider with $10\text{k}\Omega$ pull-down |
| **SSD1306 OLED SDA** | `GPIO 21` | In-Cab Driver Display Data | I2C Protocol ($3.3\text{V}$) |
| **SSD1306 OLED SCL** | `GPIO 22` | In-Cab Driver Display Clock | I2C Protocol ($3.3\text{V}$) |
| **Piezo Buzzer** | `GPIO 25` | Driver Acoustic Warning | NPN transistor or direct PWM |
| **Green LED (Safe)** | `GPIO 12` | Safe Clearance Indicator | $220\Omega$ current-limiting resistor |
| **Yellow LED (Warn)** | `GPIO 13` | Proximity Caution Indicator | $220\Omega$ current-limiting resistor |
| **Red LED (Danger)** | `GPIO 14` | Emergency Halt Indicator | $220\Omega$ current-limiting resistor |
| **Headlight LED** | `GPIO 27` | High-Power Tunnel Headlight | NPN / MOSFET driver circuit |

---

## 📡 Firebase Data Schema & Live Streaming

### Telemetry Packet Pushed by ESP32:
```json
{
  "vehicleId": "V-01",
  "distance": 182.5,
  "ldr": 320,
  "headlight": "ON",
  "headlightActive": true,
  "status": "WARNING",
  "safetyAction": "MOVE LEFT",
  "actionExplanation": "Front vehicle detected. Left passing bay clear.",
  "timestamp": 1727431200000,
  "system": {
    "esp32": "CONNECTED",
    "wifi": "CONNECTED",
    "ultrasonic": "ACTIVE",
    "ldr": "ACTIVE",
    "oled": "ACTIVE",
    "buzzer": "ACTIVE",
    "leds": "ACTIVE"
  }
}
```

### Steps to Connect Live Hardware:
1. Open your Firebase Realtime Database in the Firebase Console.
2. In `esp32_firmware/esp32_mine_safety.ino`, set your Wi-Fi credentials and database URL:
   ```cpp
   const char* WIFI_SSID = "Your_WiFi_SSID";
   const char* WIFI_PASSWORD = "Your_WiFi_Password";
   const char* FIREBASE_URL = "https://your-project-default-rtdb.firebaseio.com/vehicles/V-01.json";
   ```
3. Upload the sketch to your ESP32 using the Arduino IDE.
4. On the Dashboard, click **Firebase Setup** in the top bar and paste your Firebase Database URL.
5. Click **2. Live Hardware Mode (ESP32)** — telemetry will stream live into the control room!

---

## 🔬 Future Sensor Roadmap (Academic & Engineering Integrity)

To maintain absolute academic and engineering honesty for hackathon evaluators, SMVSS clearly differentiates between physical prototype components and simulated extensions:

| Metric / Parameter | Hackathon Prototype Status | Production Mining Sensor for Phase 2 | Protocol / Bus |
| :--- | :--- | :--- | :--- |
| **Forward Proximity** | **LIVE (Physical)** | HC-SR04 Ultrasonic Sonar Module | GPIO 5 / 18 |
| **Ambient Luminosity** | **LIVE (Physical)** | LDR Optical Photoresistor | GPIO 34 (ADC1) |
| **In-Cab Driver HUD** | **LIVE (Physical)** | SSD1306 0.96" I2C Monochrome OLED | I2C (GPIO 21 / 22) |
| **Acoustic Warning** | **LIVE (Physical)** | Active Piezoelectric Buzzer | GPIO 25 (PWM) |
| **Physical Status Diode** | **LIVE (Physical)** | High-Brightness LEDs (Green, Yellow, Red, White) | GPIO 12, 13, 14, 27 |
| **Potholes & Vehicle Tilt** | *Simulated in UI* | **MPU-6050 6-Axis Accelerometer / Gyroscope** | I2C Bus |
| **Shaft Drop-Off / Valley** | *Simulated in UI* | **VL53L0X Downward Time-of-Flight (ToF) Laser** | I2C Bus |
| **Airborne Dust Concentration** | *Simulated in UI* | **Sharp GP2Y1010AU0F / Plantower PMS5003** | UART / Analog ADC |
| **Combustible / Toxic Gas** | *Simulated in UI* | **MQ-2 (Smoke/CH4) / MQ-135 (Hazardous Vapors)** | Analog ADC |
| **Drift Ambient Temperature** | *Simulated in UI* | **DHT22 / SHT31 Precision Digital Sensor** | Digital 1-Wire |
| **Underground Fleet Tracking** | *Simulated in UI* | **Decawave DWM1000 Ultra-Wideband (UWB) Mesh** | SPI Bus |

---

## ⚠️ Advisory Prototype Disclaimer

> **ADVISORY DRIVER ASSISTANCE NOTICE:**
> The Smart Mine Vehicle Safety System (SMVSS) is designed and engineered as an in-cab advisory driver assistance and surface control room situational monitoring prototype. Safety instructions (`STOP`, `MOVE LEFT`, `MOVE RIGHT`, `SLOW DOWN`) provide rapid situational guidance to the vehicle operator via OLED screen, acoustic buzzer, and voice alerts. Automated mechanical emergency braking in heavy industrial haulage trucks requires direct electrical and pneumatic interfacing with vehicle-specific CAN bus architectures and electronic control unit (ECU) brake interlocks.

---

## 👨‍💻 Project Team & SIH Presentation Notes

- **Competition**: Smart India Hackathon (SIH)
- **Domain**: Mining, Disaster Management & Industrial Safety
- **Core Technology Stack**:
  - Embedded Edge: ESP32 SoC, FreeRTOS, Arduino C++
  - Surface Monitoring: Modern Responsive HTML5, CSS3 Grid/Flexbox, Vanilla JavaScript ES6+
  - Visualization: HTML5 2D Canvas Engine, Web Audio API, Web Speech API
  - Telemetry: Firebase Realtime Database REST API, JSON, WebSocket
- **Zero-Dependency Architecture**: Entire surface platform runs out of the box with zero npm packages or server installations. Simply double-click `index.html`.
