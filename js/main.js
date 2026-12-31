import { initWorld, resetDiscoveries } from "./world.js";
import { discoveries } from "./messages.js";

const $ = (selector) => document.querySelector(selector);
const intro=$("#intro"), world=$("#world"), ending=$("#ending");
const start=$("#startButton"), panel=$("#messagePanel"), close=$("#closeMessage");
const title=$("#messageTitle"), body=$("#messageBody"), number=$("#messageNumber");
const continueButton=$("#continueButton"), restart=$("#restartButton");
const progressText=$("#progressText"), progressBar=$("#progressBar");
let found=0;

function showWorld(){
  intro.classList.add("is-hidden");ending.classList.add("is-hidden");world.classList.remove("is-hidden");
  initWorld({discover:showDiscovery,onComplete:showEnding});
}
function showDiscovery(index,item){
  found++;
  title.textContent=item.title;body.textContent=item.body;number.textContent=`0${found} / 03`;
  progressText.textContent=`${found} DE 3 DESCUBIERTOS`;progressBar.style.width=`${found/3*100}%`;
  panel.classList.remove("is-hidden");
}
function hidePanel(){panel.classList.add("is-hidden");}
function showEnding(){
  hidePanel();
  window.setTimeout(()=>{world.classList.add("is-hidden");ending.classList.remove("is-hidden");},450);
}
function restartWorld(){
  found=0;progressText.textContent="0 DE 3 DESCUBIERTOS";progressBar.style.width="0%";
  resetDiscoveries();ending.classList.add("is-hidden");world.classList.remove("is-hidden");
}
start.addEventListener("click",showWorld);
close.addEventListener("click",hidePanel);
continueButton.addEventListener("click",hidePanel);
restart.addEventListener("click",restartWorld);
document.addEventListener("keydown",e=>{if(e.key==="Escape")hidePanel();});
