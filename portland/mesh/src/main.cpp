// One USB serial bridge per station. Leave powered for automatic Wi-Fi forwarding.
#include <Arduino.h>
#include <painlessMesh.h>
#include "room.h"
painlessMesh net;
String line;
bool discard = false;
bool valid(const String& s) {
  if (s.length()>2800 || !s.startsWith("DRILL1.")) return false;
  for (size_t i=7; i<s.length(); i++)
    if (!isalnum((unsigned char)s[i]) && !strchr("+/=",s[i])) return false;
  return true;
}
void setup() {
  Serial.begin(115200);
  net.init("AEGIS-training", ROOM_WIFI_PASSWORD, 5555);
  net.onReceive([](uint32_t from, String& msg){
    if(valid(msg)) Serial.println(msg);
  });
}
void loop() {
  net.update();
  static unsigned long last=0;
  if(millis()-last>3000){
    last=millis();
    Serial.printf("PEERS %u\n",(unsigned)net.getNodeList().size());
  }
  for(int i=0;i<64 && Serial.available();i++) {
    char c=Serial.read();
    if(c=='\n'){
      if(!discard && valid(line)) net.sendBroadcast(line);
      line="";
      discard=false;
    } else if(line.length()<2800) line+=c;
    else discard=true;
  }
}
