#include <Arduino.h>
// CFreeder - บอร์ดหลัก (ESP32): เซอร์โวจ่ายอาหาร + ปั๊มน้ำ
// ไลบรารี: ESP32Servo, ArduinoJson (v7)  | Board: ESP32 Dev Module
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>

// ====== แก้ตรงนี้ ======
const char* WIFI_SSID   = "ชื่อ WiFi";
const char* WIFI_PASS   = "รหัส WiFi";
const char* DEVICE_CODE = "CF-0001";
const char* DEVICE_SECRET = "รหัสลับของบอร์ด";          // ตรงกับที่ใส่ใน register_device
const int   SERVO_PIN = 18, PUMP_PIN = 19;
const int   SENSOR_PIN = 27;                          // E18-D80NK สายดำ (OUT) + pull-up 10k ไป 3.3V (ดูหมายเหตุ)            // PUMP = รีเลย์/ทรานซิสเตอร์ (HIGH = เปิด)
const int   SERVO_CLOSE = 0, SERVO_OPEN = 90;         // องศาปิด/เปิดช่องจ่าย
const float MS_PER_GRAM = 120;                        // คาลิเบรต: ชั่งอาหารจริงแล้วปรับ
const float MS_PER_ML   = 50;                         // คาลิเบรตปั๊มน้ำ
// ======================
const char* BASE = "https://ihdvvpnulgctjutqgqno.supabase.co";
const char* ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloZHZ2cG51bGdjdGp1dHFncW5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1NTA4NTgsImV4cCI6MjExMzEyNjg1OH0.LGtPmYyDURDVlXWVZbgNJ9vMiPDr5gMzhjEUr6Q0DOM";

Servo servo;
String done[8];                                       // กันจ่ายซ้ำรอบเดิมในวันเดียวกัน (id+วันที่)

String rpc(const char* fn, JsonDocument& body) {
  WiFiClientSecure c; c.setInsecure();                // ง่าย: ไม่ตรวจใบรับรอง
  HTTPClient h; h.begin(c, String(BASE) + "/rest/v1/rpc/" + fn);
  h.addHeader("apikey", ANON); h.addHeader("Authorization", String("Bearer ") + ANON);
  h.addHeader("Content-Type", "application/json");
  String b; serializeJson(body, b);
  int code = h.POST(b); String r = code == 200 ? h.getString() : "";
  Serial.printf("%s -> %d\n", fn, code);
  h.end(); return r;
}
void cmdUpdate(const char* id, const char* st, const char* err = nullptr) {
  JsonDocument d; d["p_code"] = DEVICE_CODE; d["p_secret"] = DEVICE_SECRET;
  d["p_cmd"] = id; d["p_status"] = st; if (err) d["p_error"] = err; rpc("device_command_update", d);
}
bool foodDetected() {                                 // อ่านหลายครั้งกันค่ากระพริบ
  int low = 0;
  for (int i = 0; i < 10; i++) { if (digitalRead(SENSOR_PIN) == LOW) low++; delay(20); }
  return low >= 7;                                    // LOW = เจอวัตถุ (NPN)
}
void dispenseFood(int g) { servo.write(SERVO_OPEN); delay((unsigned long)(g * MS_PER_GRAM)); servo.write(SERVO_CLOSE); }
void dispenseWater(int ml) { digitalWrite(PUMP_PIN, HIGH); delay((unsigned long)(ml * MS_PER_ML)); digitalWrite(PUMP_PIN, LOW); }

void setup() {
  Serial.begin(115200);
  pinMode(PUMP_PIN, OUTPUT); digitalWrite(PUMP_PIN, LOW);
  pinMode(SENSOR_PIN, INPUT_PULLUP);
  ESP32PWM::allocateTimer(0); servo.setPeriodHertz(50);
  servo.attach(SERVO_PIN, 500, 2400); servo.write(SERVO_CLOSE);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) { WiFi.reconnect(); delay(3000); return; }
  JsonDocument q; q["p_code"] = DEVICE_CODE; q["p_secret"] = DEVICE_SECRET;
  q["p_ssid"] = WiFi.SSID(); q["p_rssi"] = WiFi.RSSI();
  bool food = foodDetected();                         // เจอ = อาหารสูงถึงระดับเซนเซอร์
  q["p_food"] = food ? "full" : "low";
  Serial.println(food ? "food: full" : "food: low");
  String r = rpc("device_sync", q);
  if (r.length()) {
    JsonDocument res; if (!deserializeJson(res, r)) {
      for (JsonObject c : res["commands"].as<JsonArray>()) {          // คำสั่งกดมือ
        const char* id = c["id"]; String kind = c["kind"]; int amt = c["amount"];
        cmdUpdate(id, "dispensing");
        if (kind == "feed") dispenseFood(amt); else dispenseWater(amt);
        cmdUpdate(id, "done");
      }
      String date = res["local"]["date"], hhmm = String((const char*)res["local"]["time"]).substring(0, 5);
      int dow = res["local"]["dow"];
      for (JsonObject s : res["schedules"].as<JsonArray>()) {         // รอบตามเวลา
        bool day = false; for (int d : s["days"].as<JsonArray>()) if (d == dow) day = true;
        String key = String((const char*)s["id"]) + date, t = s["time"];
        if (!day || t != hhmm) continue;
        bool seen = false; for (auto& k : done) if (k == key) seen = true;
        if (seen) continue;
        static int n = 0; done[n++ % 8] = key;
        dispenseFood(s["grams"]);
        JsonDocument l; l["p_code"] = DEVICE_CODE; l["p_secret"] = DEVICE_SECRET;
        l["p_schedule"] = s["id"]; l["p_status"] = "success"; rpc("device_log_schedule", l);
      }
    }
  }
  delay(3000);
}
