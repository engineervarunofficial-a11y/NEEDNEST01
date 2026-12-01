const form=document.getElementById('donationForm');
const toast=document.getElementById('toast');
let toastTimer;
form.addEventListener('submit',e=>{
  e.preventDefault();
  const data=new FormData(form);
  toast.textContent=`Your “${data.get('item')}” listing is ready for preview. This is a demo; nothing has been published.`;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove('show'),4500);
});
document.querySelectorAll('a[href^="#"]').forEach(link=>{
  link.addEventListener('click',e=>{
    const target=document.querySelector(link.getAttribute('href'));
    if(target){e.preventDefault();target.scrollIntoView({behavior:'smooth'});}
  });
});
