(()=>{
  const body=document.body;
  const dialog=document.querySelector('#upgradeDialog');
  const accountLink=document.querySelector('#accountLink');
  const memberTitle=document.querySelector('#memberTitle');
  const introText=document.querySelector('.member-intro>p:last-child');
  const title=document.querySelector('#upgradeTitle');
  const text=document.querySelector('#upgradeText');
  const actions=[...document.querySelectorAll('[data-plan-action]')];
  let user=null;

  const labels={free:'Free',pro:'Pro',max:'Max'};
  const authUrl=(mode='login')=>`${mode==='register'?'register':'login'}.html?returnTo=${encodeURIComponent('/membership.html')}`;

  function applyAccountLink(){
    if(!user)return;
    accountLink.href='space.html';
    accountLink.textContent='个人空间';
  }

  function showBetaAccess(){
    body.classList.add('beta-free-downloads');
    memberTitle.textContent='第一波内测已经开放';
    introText.textContent='内测期间，注册并登录即可使用全部工具，也可以下载和导出结果。当前不需要付费或升级会员。';
    document.querySelector('.plan-grid').hidden=true;
    document.querySelector('.same-rights').hidden=true;
    document.querySelector('.member-terms').hidden=true;
    dialog.hidden=true;
    const panel=document.createElement('section');
    panel.className='beta-access-card';
    panel.setAttribute('aria-label','内测使用说明');
    panel.innerHTML=`<p class="eyebrow">FRIENDS BETA</p><h2>${user?'你的内测下载权限已经生效':'注册登录后，下载权限会自动生效'}</h2><p>网站、公众号排版、分格漫画、配色和 Skill 下载都已开放。后续正式收费时，会员规则会另行说明，不会在本轮内测中突然要求付款。</p><a class="beta-access-action" href="${user?'index.html?island=enter':authUrl('register')}">${user?'进入首页开始使用':'注册并进入内测'}</a><small>${user?'当前账号已登录，可直接下载。':'已有账号可以直接登录。'}</small>`;
    document.querySelector('main').append(panel);
  }

  const showUpgrade=plan=>{
    title.textContent=`联系梦玉开通 ${labels[plan]}`;
    text.textContent=`扫码添加梦玉，添加时请备注“OPC能力岛”，并选择要开通的 ${labels[plan]} 方案。确认后会在原账户上人工开通。`;
    if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
  };

  function applyPaidAccountState(){
    const tier=user?.membership?.tier||'free';
    document.querySelectorAll('[data-plan-card]').forEach(card=>card.classList.toggle('current',!!user&&card.dataset.planCard===tier));
    actions.forEach(action=>{
      const plan=action.dataset.planAction;
      action.disabled=false;
      if(plan==='free'){
        if(user){action.textContent=tier==='free'?'当前方案':'Free 方案';action.removeAttribute('href');action.setAttribute('aria-disabled','true');}
        return;
      }
      if(!user){action.textContent='登录后升级';return;}
      action.textContent=tier===plan?'当前方案':'联系梦玉开通';
      action.disabled=tier===plan;
    });
    actions.forEach(action=>action.addEventListener('click',event=>{
      const plan=action.dataset.planAction;
      if(plan==='free')return;
      if(!user){location.href=authUrl('login');return;}
      event.preventDefault();showUpgrade(plan);
    }));
    document.querySelector('#dialogClose').addEventListener('click',()=>dialog.close());
    document.querySelector('#dialogDone').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
  }

  Promise.all([
    fetch('/api/config').then(r=>r.ok?r.json():{}),
    fetch('/api/me').then(r=>r.ok?r.json():null),
  ]).then(([config,data])=>{
    user=data?.authenticated?data.user:null;
    applyAccountLink();
    if(config.betaFreeDownloads)showBetaAccess();
    else applyPaidAccountState();
  }).catch(()=>applyPaidAccountState()).finally(()=>body.classList.remove('membership-loading'));
})();
