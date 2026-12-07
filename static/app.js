const fileInput=document.querySelector("#fileInput");
const dropzone=document.querySelector("#dropzone");
const uploadPrompt=document.querySelector("#uploadPrompt");
const previewWrap=document.querySelector("#previewWrap");
const preview=document.querySelector("#preview");
const fileName=document.querySelector("#fileName");
const classifyButton=document.querySelector("#classifyButton");
const buttonLabel=classifyButton.querySelector(".button-label");
const spinner=classifyButton.querySelector(".spinner");
const topK=document.querySelector("#topK");
const topKValue=document.querySelector("#topKValue");
const results=document.querySelector("#results");
const errorMessage=document.querySelector("#errorMessage");
let selectedFile=null;
let previewUrl=null;

function showError(message){errorMessage.textContent=message;errorMessage.hidden=false}
function clearError(){errorMessage.hidden=true;errorMessage.textContent=""}
function setFile(file){
  clearError();
  if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){showError("Please choose a JPG, PNG, or WebP image.");return}
  if(file.size>10*1024*1024){showError("That image is larger than 10 MB. Please choose a smaller file.");return}
  selectedFile=file;
  if(previewUrl)URL.revokeObjectURL(previewUrl);
  previewUrl=URL.createObjectURL(file);
  preview.src=previewUrl;fileName.textContent=file.name;
  uploadPrompt.hidden=true;previewWrap.hidden=false;classifyButton.disabled=false;results.hidden=true;
}
function openPicker(){fileInput.click()}
dropzone.addEventListener("click",e=>{if(e.target.id!=="changeImage")openPicker()});
dropzone.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openPicker()}});
document.querySelector("#changeImage").addEventListener("click",e=>{e.stopPropagation();openPicker()});
fileInput.addEventListener("change",()=>setFile(fileInput.files[0]));
["dragenter","dragover"].forEach(name=>dropzone.addEventListener(name,e=>{e.preventDefault();dropzone.classList.add("dragover")}));
["dragleave","drop"].forEach(name=>dropzone.addEventListener(name,e=>{e.preventDefault();dropzone.classList.remove("dragover")}));
dropzone.addEventListener("drop",e=>setFile(e.dataTransfer.files[0]));
topK.addEventListener("input",()=>topKValue.textContent=topK.value+" result"+(topK.value==="1"?"":"s"));

function renderResults(data){
  const [best,...others]=data.predictions;
  document.querySelector("#bestResult").innerHTML='<div><div class="best-kicker">✳ &nbsp; TOP PREDICTION</div><div class="best-label"></div></div><div class="best-score"></div>';
  document.querySelector(".best-label").textContent=best.label;
  document.querySelector(".best-score").textContent=(best.confidence*100).toFixed(1)+"%";
  const list=document.querySelector("#otherResults");list.replaceChildren();
  others.forEach((item,index)=>{
    const card=document.createElement("div");card.className="prediction";
    const top=document.createElement("div");top.className="prediction-top";
    const name=document.createElement("span");name.textContent=(index+2)+". "+item.label;
    const score=document.createElement("span");score.textContent=(item.confidence*100).toFixed(1)+"%";
    top.append(name,score);
    const bar=document.createElement("div");bar.className="bar";
    const fill=document.createElement("span");fill.style.width=(item.confidence*100)+"%";bar.append(fill);
    card.append(top,bar);list.append(card);
  });
  results.hidden=false;
}
classifyButton.addEventListener("click",async()=>{
  if(!selectedFile)return;
  clearError();classifyButton.disabled=true;buttonLabel.hidden=true;spinner.hidden=false;
  classifyButton.setAttribute("aria-busy","true");
  try{
    const body=new FormData();body.append("file",selectedFile);body.append("top_k",topK.value);
    const response=await fetch("/api/predict",{method:"POST",body});
    const payload=await response.json();
    if(!response.ok)throw new Error(payload.detail||"Prediction failed. Please try again.");
    renderResults(payload);
    results.scrollIntoView({behavior:"smooth",block:"nearest"});
  }catch(error){showError(error.message||"Could not connect to the classifier API. Please try again.")}
  finally{classifyButton.disabled=false;buttonLabel.hidden=false;spinner.hidden=true;classifyButton.removeAttribute("aria-busy")}
});
document.querySelector("#resetButton").addEventListener("click",()=>{
  selectedFile=null;fileInput.value="";preview.removeAttribute("src");
  if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;
  previewWrap.hidden=true;uploadPrompt.hidden=false;classifyButton.disabled=true;results.hidden=true;clearError();
  window.scrollTo({top:0,behavior:"smooth"});
});
