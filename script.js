// script.js

const uploadArea = document.getElementById("uploadArea");
const imageInput = document.getElementById("imageInput");
const preview = document.getElementById("preview");
const imageCount = document.getElementById("imageCount");

const clearBtn = document.getElementById("clearBtn");
const convertBtn = document.getElementById("convertBtn");
const autoCropBtn = document.getElementById("autoCropBtn");

const camera = document.getElementById("camera");
const canvas = document.getElementById("canvas");

const startCamera = document.getElementById("startCamera");
const captureBtn = document.getElementById("captureBtn");
const stopCamera = document.getElementById("stopCamera");

const cropModal = document.getElementById("cropModal");
const cropImage = document.getElementById("cropImage");

const saveCrop = document.getElementById("saveCrop");
const cancelCrop = document.getElementById("cancelCrop");

let imageFiles = [];
let stream;
let cropper;
let currentCropIndex;

// Rearrange Images
new Sortable(preview, {

  animation:200,

  ghostClass:"sortable-ghost",

  chosenClass:"sortable-chosen",

  onEnd:(evt)=>{

    const movedItem =
      imageFiles.splice(
        evt.oldIndex,
        1
      )[0];

    imageFiles.splice(
      evt.newIndex,
      0,
      movedItem
    );

    renderPreview();

  }

});

// Upload click
uploadArea.addEventListener("click", () => {
  imageInput.click();
});

// Upload images
imageInput.addEventListener("change", (e) => {
  handleFiles(e.target.files);
});

// Drag drop
uploadArea.addEventListener("dragover",(e)=>{
  e.preventDefault();
});

uploadArea.addEventListener("drop",(e)=>{
  e.preventDefault();
  handleFiles(e.dataTransfer.files);
});

// Handle files
function handleFiles(files){

  const validFiles = [...files].filter(file =>
    file.type.startsWith("image/")
  );

  imageFiles.push(...validFiles);

  renderPreview();
}

// Render preview
function renderPreview(){

  preview.innerHTML = "";

  imageFiles.forEach((file,index)=>{

    const reader = new FileReader();

    reader.onload = (e)=>{

      const card = document.createElement("div");

      card.className = "card";

      card.innerHTML = `
        <img src="${e.target.result}">

        <div class="overlay">

          <button
          class="small-btn crop"
          onclick="cropImageFile(${index})">
            Crop
          </button>

          <button
          class="small-btn delete"
          onclick="removeImage(${index})">
            Delete
          </button>

        </div>
      `;

      preview.appendChild(card);

    };

    reader.readAsDataURL(file);

  });

  imageCount.innerText = imageFiles.length;

  convertBtn.classList.toggle(
    "hidden",
    imageFiles.length === 0
  );

  clearBtn.classList.toggle(
    "hidden",
    imageFiles.length === 0
  );

  autoCropBtn.classList.toggle(
    "hidden",
    imageFiles.length === 0
  );

}

// Remove image
function removeImage(index){

  imageFiles.splice(index,1);

  renderPreview();
}

// Crop image
window.cropImageFile = function(index){

  currentCropIndex = index;

  const file = imageFiles[index];

  const reader = new FileReader();

  reader.onload = (e)=>{

    cropImage.src = e.target.result;

    cropModal.style.display = "flex";

    if(cropper){
      cropper.destroy();
    }

    cropper = new Cropper(cropImage,{
      viewMode:1,
      autoCropArea:1
    });

  };

  reader.readAsDataURL(file);
}

// Save crop
saveCrop.addEventListener("click",()=>{

  const croppedCanvas =
    cropper.getCroppedCanvas();

  croppedCanvas.toBlob((blob)=>{

    const croppedFile = new File(
      [blob],
      `cropped-${Date.now()}.jpg`,
      {
        type:"image/jpeg"
      }
    );

    imageFiles[currentCropIndex] =
      croppedFile;

    cropper.destroy();

    cropModal.style.display = "none";

    renderPreview();

  });

});

// Cancel crop
cancelCrop.addEventListener("click",()=>{

  cropModal.style.display = "none";

  if(cropper){
    cropper.destroy();
  }

});

// Auto Crop All Images
autoCropBtn.addEventListener(
  "click",
  async ()=>{

    const croppedImages = [];

    for(const file of imageFiles){

      const cropped =
        await autoCropImage(file);

      croppedImages.push(cropped);

    }

    imageFiles = croppedImages;

    renderPreview();

    alert("Auto Crop Completed");

});

// Auto Crop Function
function autoCropImage(file){

  return new Promise((resolve)=>{

    const reader = new FileReader();

    reader.onload = (e)=>{

      const img = new Image();

      img.onload = ()=>{

        const canvas =
          document.createElement(
            "canvas"
          );

        const ctx =
          canvas.getContext("2d");

        canvas.width = img.width;
        canvas.height = img.height;

        ctx.drawImage(img,0,0);

        const imageData =
          ctx.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
          );

        const data = imageData.data;

        let top = canvas.height;
        let left = canvas.width;
        let right = 0;
        let bottom = 0;

        for(let y=0;y<canvas.height;y++){

          for(let x=0;x<canvas.width;x++){

            const index =
              (y * canvas.width + x) * 4;

            const r = data[index];
            const g = data[index+1];
            const b = data[index+2];

            if(
              r < 240 ||
              g < 240 ||
              b < 240
            ){

              if(x < left) left = x;
              if(x > right) right = x;
              if(y < top) top = y;
              if(y > bottom) bottom = y;

            }

          }

        }

        const width =
          right - left;

        const height =
          bottom - top;

        const cropCanvas =
          document.createElement(
            "canvas"
          );

        cropCanvas.width = width;
        cropCanvas.height = height;

        const cropCtx =
          cropCanvas.getContext("2d");

        cropCtx.drawImage(

          canvas,

          left,
          top,
          width,
          height,

          0,
          0,
          width,
          height

        );

        cropCanvas.toBlob((blob)=>{

          const croppedFile =
            new File(

              [blob],

              `auto-crop-${Date.now()}.jpg`,

              {
                type:"image/jpeg"
              }

            );

          resolve(croppedFile);

        });

      };

      img.src = e.target.result;

    };

    reader.readAsDataURL(file);

  });

}

// Open camera
startCamera.addEventListener("click", async () => {

  try{

    if(stream){

      stream.getTracks().forEach(track =>
        track.stop()
      );

    }

    const selectedCamera =
      document.getElementById(
        "cameraSelect"
      ).value;

    stream =
      await navigator.mediaDevices
      .getUserMedia({

        video:{
          facingMode:selectedCamera
        }

      });

    camera.srcObject = stream;

    camera.style.display = "block";

    captureBtn.classList.remove("hidden");

    stopCamera.classList.remove("hidden");

  }catch(err){

    alert("Unable to access camera");

  }

});

// Capture image
captureBtn.addEventListener("click",()=>{

  canvas.width = camera.videoWidth;
  canvas.height = camera.videoHeight;

  const ctx = canvas.getContext("2d");

  ctx.drawImage(camera,0,0);

  canvas.toBlob((blob)=>{

    const file = new File(
      [blob],
      `capture-${Date.now()}.jpg`,
      {
        type:"image/jpeg"
      }
    );

    imageFiles.push(file);

    renderPreview();

  });

});

// Stop camera
stopCamera.addEventListener("click",()=>{

  if(stream){

    stream.getTracks().forEach(track =>
      track.stop()
    );

  }

  camera.style.display = "none";

  captureBtn.classList.add("hidden");

  stopCamera.classList.add("hidden");

});

// Clear images
clearBtn.addEventListener("click",()=>{

  imageFiles = [];

  renderPreview();

});

// Convert PDF
convertBtn.addEventListener("click",async()=>{

  if(imageFiles.length === 0){

    alert("Upload images first");

    return;
  }

  const { jsPDF } = window.jspdf;

  const pdf = new jsPDF();

  const imagesPerPage =
    parseInt(
      document.getElementById(
        "imagesPerPage"
      ).value
    );

  let positions = [];

  if(imagesPerPage === 1){

    positions = [
      {x:10,y:10,w:190,h:270}
    ];
  }

  if(imagesPerPage === 2){

    positions = [

      {x:10,y:10,w:190,h:130},

      {x:10,y:145,w:190,h:130}

    ];
  }

  if(imagesPerPage === 4){

    positions = [

      {x:10,y:10,w:90,h:120},

      {x:110,y:10,w:90,h:120},

      {x:10,y:145,w:90,h:120},

      {x:110,y:145,w:90,h:120}

    ];
  }

  for(let i=0;i<imageFiles.length;i++){

    if(i > 0 &&
      i % imagesPerPage === 0){

      pdf.addPage();
    }

    const file = imageFiles[i];

    const imageData =
      await readFile(file);

    const pos =
      positions[i % imagesPerPage];

    pdf.addImage(
      imageData,
      'JPEG',
      pos.x,
      pos.y,
      pos.w,
      pos.h
    );

  }

  const pdfName =
    document.getElementById(
      "pdfName"
    ).value.trim();

  pdf.save(
    `${pdfName || "photos-to-pdf"}.pdf`
  );

});

// Read file
function readFile(file){

  return new Promise(resolve=>{

    const reader = new FileReader();

    reader.onload = (e)=>
      resolve(e.target.result);

    reader.readAsDataURL(file);

  });

}