// AEGIS drill. One device per role. Never send private information.
// Choose a compliant frequency and power for YOUR region and radio.
// Keep this disabled until a qualified adult verifies antenna, duty cycle and limits.
#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <LoRa.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
constexpr char ROLE='A'; // A shelter, B relay, C desk
constexpr long BAND_HZ=0;
constexpr int POWER_DBM=2;
constexpr bool AUTHORIZED=false;
constexpr int BUTTON=27;
Adafruit_SSD1306 screen(128,64,&Wire,-1);
bool oled=false;
uint32_t current=0, seen[16]={}, waiting=0;
int nextSlot=0;
unsigned long lastSent=0;
bool buttonWasDown=false;
void show(String s){
 Serial.println(s);
 if(oled){
  screen.clearDisplay();
  screen.setCursor(0,0);
  screen.setTextColor(SSD1306_WHITE);
  screen.println("AEGIS DRILL");
  screen.println(ROLE);
  screen.println(s);
  screen.display();
 }
}
void transmit(char src, char dst, uint32_t id){
 char packet[32];
 snprintf(packet,sizeof(packet),"DRILL1,%c,%c,%08lX",src,dst,(unsigned long)id);
 LoRa.beginPacket();
 LoRa.print(packet);
 LoRa.endPacket();
 LoRa.receive();
}
void setup(){
 Serial.begin(115200);
 Wire.begin(21,22);
 oled=screen.begin(SSD1306_SWITCHCAPVCC,0x3C);
 pinMode(BUTTON,INPUT_PULLUP);
 if(!AUTHORIZED||BAND_HZ<=0){show("Radio disabled");while(true)delay(500);}
 SPI.begin(18,19,23,5);
 LoRa.setPins(5,14,26);
 if(!LoRa.begin(BAND_HZ)){show("Check radio");while(true)delay(500);}
 LoRa.setTxPower(POWER_DBM);
 LoRa.setSyncWord(0x37);
 LoRa.enableCrc();
 LoRa.receive();
 show("Ready");
}
void loop(){
 unsigned long now=millis();
 bool down=digitalRead(BUTTON)==LOW;
 if(ROLE=='A'&&down&&!buttonWasDown&&(!lastSent||now-lastSent>60000UL)){
  if(current==0)current=esp_random()|1UL;
  lastSent=now;
  transmit('A','B',current);
  show("Alert "+String(current,HEX));
 }
 buttonWasDown=down;
 int count=LoRa.parsePacket();
 if(count<=0)return;
 String s;
 while(LoRa.available())s+=(char)LoRa.read();
 char src,dst; unsigned long id;
 if(s.length()!=19||sscanf(s.c_str(),"DRILL1,%c,%c,%8lx",&src,&dst,&id)!=3||!id||dst!=ROLE)return;
 if(ROLE=='B'&&src=='A'){
  waiting=id;
  delay(180);
  transmit('B','C',id);
  show("Relay "+String(id,HEX));
 }else if(ROLE=='C'&&src=='B'){
  bool duplicate=false;
  for(uint32_t old:seen)if(old==id)duplicate=true;
  if(!duplicate){
   seen[nextSlot++%16]=id;
   show("New "+String(id,HEX));
  }
  delay(180);
  transmit('C','B',id);
 }else if(ROLE=='B'&&src=='C'&&waiting==id){
  delay(180);
  transmit('B','A',id);
  show("Receipt sent");
  waiting=0;
 }else if(ROLE=='A'&&src=='B'&&current==id){
  show("Receipt "+String(id,HEX));
  current=0;
 }
}
