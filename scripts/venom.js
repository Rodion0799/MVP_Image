// ----- VENOM: декорирование всех кнопок (в т.ч. динамических) -----
function decorateButtons(){
    document.querySelectorAll('.btn:not([data-venom])').forEach(b=>{
        b.dataset.venom='1';
        const label=document.createElement('span');
        label.className='btn-label';
        while(b.firstChild)label.appendChild(b.firstChild);
        b.appendChild(label);
        const v=document.createElement('span');
        v.className='venom';
        v.innerHTML='<i></i><i></i><i></i><i></i><i></i>';
        b.appendChild(v);
    });
}
function initVenom(){
    decorateButtons();
    let raf=null;
    new MutationObserver(()=>{
        if(raf)return;
        raf=requestAnimationFrame(()=>{raf=null;decorateButtons()});
    }).observe(document.body,{childList:true,subtree:true});
    document.addEventListener('pointermove',e=>{
        const b=e.target&&e.target.closest?e.target.closest('.btn'):null;
        if(!b)return;
        const r=b.getBoundingClientRect();
        b.style.setProperty('--mx',(e.clientX-r.left)+'px');
        b.style.setProperty('--my',(e.clientY-r.top)+'px');
    },{passive:true});
}