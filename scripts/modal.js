function openModal(html){$('modalBox').innerHTML=html;$('modalOverlay').classList.add('open');document.body.classList.add('modal-open');decorateButtons()}
function closeModal(){$('modalOverlay').classList.remove('open');$('modalBox').innerHTML='';document.body.classList.remove('modal-open')}
$('modalOverlay').addEventListener('click',e=>{if(e.target===$('modalOverlay'))closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();openDmWith=null});

let toastTimer=null;
function toast(msg){
    document.querySelectorAll('.toast').forEach(t=>t.remove());
    clearTimeout(toastTimer);
    const t=document.createElement('div');
    t.className='toast';t.textContent=msg;
    document.body.appendChild(t);
    toastTimer=setTimeout(()=>{t.classList.add('hide');setTimeout(()=>t.remove(),250)},3200);
}