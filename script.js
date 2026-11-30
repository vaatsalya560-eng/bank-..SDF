let DB=null;
try{DB=JSON.parse(localStorage.getItem('securebank'))}catch(e){}
if(!DB)DB={users:[{role:'employee',name:'Staff Admin',email:'staff@bank.com',phone:'9000000000',pw:'Staff@123',kyc:true,active:true,bal:0,tx:[],alerts:[],fails:0,lock:0}]};
const save=()=>{try{localStorage.setItem('securebank',JSON.stringify(DB))}catch(e){}};
const $=id=>document.getElementById(id);
const money=n=>'₹'+Number(n).toLocaleString('en-IN',{minimumFractionDigits:2});
let cur=null,otp='',cb=null;

function toast(m,ms=4000){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(t.h);t.h=setTimeout(()=>t.style.display='none',ms)}
function tab(n){['login','reg','forgot'].forEach(x=>$('t-'+x).hidden=x!==n)}
function needOtp(fn){otp=String(Math.floor(100000+Math.random()*900000));cb=fn;$('otp-in').value='';$('modal').style.display='flex';toast('Demo SMS: your OTP is '+otp,8000)}
function checkOtp(){if($('otp-in').value!==otp)return toast('Wrong OTP');$('modal').style.display='none';const f=cb;cb=null;f()}
function alertU(u,m){u.alerts.unshift(new Date().toLocaleString()+' - '+m);u.alerts=u.alerts.slice(0,8)}

function login(){
 const u=DB.users.find(x=>x.email===$('l-email').value.trim().toLowerCase());
 if(!u)return toast('Invalid email or password');
 if(u.lock>Date.now())return toast('Account temporarily locked. Try again in '+Math.ceil((u.lock-Date.now())/1000)+'s');
 if(!u.active)return toast('This account is closed');
 if(u.pw!==$('l-pw').value){
  u.fails++;
  if(u.fails>=7){u.fails=0;u.lock=Date.now()+60000;alertU(u,'Account locked after 7 failed logins');save();return toast('7 failed attempts. Account locked for 1 minute')}
  save();return toast('Invalid email or password ('+(7-u.fails)+' attempts left)')}
 u.fails=0;save();
 needOtp(()=>{cur=u;alertU(u,'Login successful');save();enter()});
}
function enter(){
 $('v-auth').hidden=true;$('out').hidden=false;
 $('v-dash').hidden=cur.role==='employee';$('v-staff').hidden=cur.role!=='employee';
 cur.role==='employee'?renderStaff():render();
}
function logout(){cur=null;$('v-dash').hidden=true;$('v-staff').hidden=true;$('v-auth').hidden=false;$('out').hidden=true;$('l-pw').value=''}

function makeUser(name,email,phone,pw,idno){
 email=email.trim().toLowerCase();phone=phone.trim();
 if(!name.trim()||!email||!phone||pw.length<8)return toast('Fill all fields (password min 8 chars)'),null;
 if(DB.users.some(u=>u.email===email||u.phone===phone))return toast('Email or phone already attached to another account'),null;
 const u={role:'customer',name:name.trim(),email,phone,pw,kyc:/^[A-Za-z0-9]{6,}$/.test(idno.trim()),active:true,bal:0,tx:[],alerts:[],fails:0,lock:0};
 alertU(u,'Digital account created');DB.users.push(u);save();return u;
}
function register(){
 if(!$('r-doc').files.length)return toast('Please link your ID document');
 const u=makeUser($('r-name').value,$('r-email').value,$('r-phone').value,$('r-pw').value,$('r-id').value);
 if(u){toast('Account created. KYC: '+(u.kyc?'verified':'failed'));tab('login')}
}
function staffCreate(){
 const u=makeUser($('s-name').value,$('s-email').value,$('s-phone').value,$('s-pw').value,$('s-id').value);
 if(u){toast('Customer account created');renderStaff()}
}
function forgot(){
 const u=DB.users.find(x=>x.email===$('f-email').value.trim().toLowerCase()&&x.phone===$('f-phone').value.trim());
 if(!u)return toast('No account matches that email and phone');
 needOtp(()=>{const p=prompt('Enter new password (min 8 chars)');if(p&&p.length>=8){u.pw=p;u.fails=0;u.lock=0;alertU(u,'Password reset');save();toast('Password updated. Please log in');tab('login')}else toast('Password too short')});
}

function post(type,amt,note){
 cur.bal+=type==='cr'?amt:-amt;
 cur.tx.unshift({d:new Date().toLocaleString(),n:note,a:amt,t:type,b:cur.bal});
 alertU(cur,(type==='cr'?'Credited ':'Debited ')+money(amt)+' - '+note);save();render();
}
function move(k){
 const a=parseFloat($('m-amt').value);if(!(a>0))return toast('Enter a valid amount');
 if(k==='wd'&&a>cur.bal)return toast('Insufficient funds: withdrawal blocked');
 post(k==='dep'?'cr':'db',a,k==='dep'?'Deposit':'Withdrawal');$('m-amt').value='';
}
function bill(){
 const a=parseFloat($('b-amt').value),n=$('b-bill').value;
 if(!(a>0))return toast('Enter a valid amount');
 if(a>cur.bal)return toast('Insufficient funds: payment blocked');
 needOtp(()=>{post('db',a,'Bill payment - '+n);$('b-amt').value='';toast('Bill paid')});
}
function closeAcc(){
 if(cur.bal>0)return toast('Withdraw your balance before closing');
 if(!confirm('Close this account permanently?'))return;
 cur.active=false;alertU(cur,'Account closed');save();logout();toast('Account closed');
}
function render(){
 $('d-name').textContent=cur.name;$('d-bal').textContent=money(cur.bal);
 const k=$('d-kyc');k.textContent=cur.kyc?'KYC verified':'KYC pending';k.className='badge'+(cur.kyc?'':' no');
 $('d-info').textContent=cur.email+' | '+cur.phone;
 $('d-alerts').innerHTML=cur.alerts.map(x=>'<li>'+x+'</li>').join('')||'<li>No alerts</li>';
 $('d-tx').innerHTML=cur.tx.map(t=>`<tr><td>${t.d}</td><td>${t.n}</td><td class="${t.t}">${t.t==='cr'?'+':'-'}${money(t.a)}</td><td>${money(t.b)}</td></tr>`).join('')||'<tr><td colspan="4">No transactions yet</td></tr>';
}
function renderStaff(){
 $('s-list').innerHTML=DB.users.filter(u=>u.role==='customer').map(u=>`<tr><td>${u.name}</td><td>${u.email}</td><td>${u.kyc?'Verified':'Pending'}</td><td>${u.active?'Active':'Closed'}</td></tr>`).join('')||'<tr><td colspan="4">No customers yet</td></tr>';
}