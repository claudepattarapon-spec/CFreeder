#include <Arduino.h>
// CFreeder - ESP32-CAM (AI Thinker): อัปโหลดภาพล่าสุดขึ้น Supabase Storage ทุก ~2.5 วิ
// Board: AI Thinker ESP32-CAM  | ไลบรารี: ArduinoJson (v7)
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include "esp_camera.h"

// ====== แก้ตรงนี้ ======
const char* WIFI_SSID   = "ชื่อ WiFi";
const char* WIFI_PASS   = "รหัส WiFi";
const char* DEVICE_CODE = "CF-0001";
const char* DEVICE_SECRET = "รหัสลับของบอร์ด";
// ======================
const char* BASE = "https://ihdvvpnulgctjutqgqno.supabase.co";
const char* ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloZHZ2cG51bGdjdGp1dHFncW5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1NTA4NTgsImV4cCI6MjExMzEyNjg1OH0.LGtPmYyDURDVlXWVZbgNJ9vMiPDr5gMzhjEUr6Q0DOM";

void setup() {
  Serial.begin(115200);
  camera_config_t c = {};
  c.ledc_channel = LEDC_CHANNEL_0; c.ledc_timer = LEDC_TIMER_0;
  c.pin_d0 = 5; c.pin_d1 = 18; c.pin_d2 = 19; c.pin_d3 = 21; c.pin_d4 = 36; c.pin_d5 = 39; c.pin_d6 = 34; c.pin_d7 = 35;
  c.pin_xclk = 0; c.pin_pclk = 22; c.pin_vsync = 25; c.pin_href = 23; c.pin_sccb_sda = 26; c.pin_sccb_scl = 27;
  c.pin_pwdn = 32; c.pin_reset = -1; c.xclk_freq_hz = 20000000; c.pixel_format = PIXFORMAT_JPEG;
  c.frame_size = FRAMESIZE_VGA; c.jpeg_quality = 14; c.fb_count = 1;
  if (esp_camera_init(&c) != ESP_OK) { Serial.println("camera init failed"); delay(3000); ESP.restart(); }
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) { WiFi.reconnect(); delay(3000); return; }
  camera_fb_t* fb = esp_camera_fb_get();
  if (fb) {
    WiFiClientSecure cl; cl.setInsecure();
    HTTPClient h; h.begin(cl, String(BASE) + "/storage/v1/object/cam/" + DEVICE_CODE + "/latest.jpg");
    h.addHeader("apikey", ANON); h.addHeader("Authorization", String("Bearer ") + ANON);
    h.addHeader("Content-Type", "image/jpeg"); h.addHeader("x-upsert", "true");
    int code = h.POST(fb->buf, fb->len); h.end();
    esp_camera_fb_return(fb);
    if (code == 200) {
      HTTPClient s; s.begin(cl, String(BASE) + "/rest/v1/rpc/device_cam_seen");
      s.addHeader("apikey", ANON); s.addHeader("Authorization", String("Bearer ") + ANON); s.addHeader("Content-Type", "application/json");
      s.POST(String("{\"p_code\":\"") + DEVICE_CODE + "\",\"p_secret\":\"" + DEVICE_SECRET + "\"}"); s.end();
    } else Serial.printf("upload -> %d\n", code);
  }
  delay(2500);
}
