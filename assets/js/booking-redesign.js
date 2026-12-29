(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
var SERVICES=[
{key:'kundli',icon:'\u2638',bg:'linear-gradient(145deg,#ff9a3c,#e65100)',name:'कुंडली विश्लेषण',fee:'₹1300',line:'ग्रह, दशा और दोष से राजयोग का मार्ग'},
{key:'tantra',icon:'\uD83D\uDD31',bg:'linear-gradient(145deg,#9b59d0,#5e1a8a)',name:'तंत्र परामर्श',fee:'₹1700',line:'माँ काली साधना व तंत्र उपाय का मार्गदर्शन'},
{key:'counselling',icon:'\uD83E\uDE94',bg:'linear-gradient(145deg,#ff6fa5,#c2185b)',name:'Spiritual Counselling',fee:'₹2100',line:'मानसिक तनाव व जीवन उलझन में शांति का मार्ग'},
{key:'both',icon:'\u2638\uD83D\uDD31',bg:'linear-gradient(145deg,#42a5f5,#0d47a1)',name:'तंत्र + कुंडली',fee:'₹2300',line:'कुंडली देखकर तंत्र उपाय सहित पूरा मार्ग'},
{key:'paranormal',icon:'\uD83D\uDC41',bg:'linear-gradient(145deg,#283593,#0a1030)',name:'Paranormal परामर्श',fee:'₹2700',line:'अज्ञात भय व नकारात्मक ऊर्जा पर परामर्श'},
{key:'spiritual',icon:'\uD83E\uDEB7',bg:'linear-gradient(145deg,#43c465,#146b32)',name:'आध्यात्मिक परामर्श',fee:'₹501',line:'साधना व आध्यात्मिक प्रश्नों का सरल मार्ग'}];
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
function wrapOf(node){if(!node)return null;return node.closest('.field')||node.parentElement}
function section(num,title,extra){var s=el('section','bk-sec'+(extra?' '+extra:''));s.appendChild(el('h3','',"<span class='bk-num'>"+num+"</span> "+title));return s}
function setLabel(id,text){var i=$(id);if(!i)return;var w=wrapOf(i);var l=w?w.querySelector('label'):null;if(l)l.textContent=text}
function init(){
var page=$('bookingPage');if(!page||page.dataset.bkDone)return;page.dataset.bkDone='1';
var container=page.querySelector('form')||page;
var wrap=el('div','bk-wrap');
var head=el('div','bk-head',"<div class='bk-om'>ॐ काली</div><div class='bk-title'>परामर्श Appointment</div><div class='bk-sub'>Kaali Astro Spiritual Sadhna Peeth</div>");
wrap.appendChild(head);
var s1=section(1,'आपकी जानकारी'),s2=section(2,'परामर्श चुनिए'),s3=section(3,'आपकी समस्या'),s4=section(4,'तिथि चुनिए'),s5=section(5,'समय चुनिए'),s6=section(6,'Payment — दक्षिणा','bk-pay');
['inName','inPhone','inDob','inTob','inPob'].forEach(function(id){var w=wrapOf($(id));if(w)s1.appendChild(w)});
setLabel('inName','पूरा नाम *');setLabel('inPhone','WhatsApp नंबर *');setLabel('inDob','जन्म तिथि');setLabel('inTob','जन्म समय');setLabel('inPob','जन्म स्थान');
var sel=$('inService');
if(sel){var sw=wrapOf(sel);if(sw)s2.appendChild(sw);sel.classList.add('bk-service-select');var sl=sw?sw.querySelector('label'):null;if(sl)sl.style.display='none';buildDropdown(sel,s2)}
var pw=wrapOf($('inProblem'));if(pw)s3.appendChild(pw);setLabel('inProblem','अपनी समस्या लिखिए');
var dg=$('dateGrid');if(dg)s4.appendChild(dg);
var sg=$('slotGrid');if(sg)s5.appendChild(sg);
var pay=$('payBox');if(pay)s6.appendChild(pay);
['inUtr','inShot'].forEach(function(id){var n=$(id);if(n&&!s6.contains(n)){var w=wrapOf(n);if(w)s6.appendChild(w)}});
setLabel('inUtr','Transaction ID (UTR)');setLabel('inShot','Payment Screenshot');
[s1,s2,s3,s4,s5,s6].forEach(function(s){wrap.appendChild(s)});
var book=$('bookNowBtn');if(book){book.textContent='Book Now';wrap.appendChild(book)}
var note=page.querySelector('.booking-note,.note');if(note&&note!==book)wrap.appendChild(note);
var success=page.querySelector('#successBox,.success-box');if(success)wrap.appendChild(success);
container.appendChild(wrap);
Array.prototype.forEach.call(page.querySelectorAll(':scope > h1,:scope > h2,.booking-head'),function(h){h.style.display='none'});
lockInit(page);footerPills();bottomBar();
}
function optHtml(s){return "<span class='bk-ico' style='background:"+s.bg+"'>"+s.icon+"</span><span class='bk-opt-main'><span class='bk-opt-name'>"+s.name+"</span><span class='bk-opt-line'>"+s.line+"</span></span><span class='bk-opt-fee'>"+s.fee+"</span>"}
function matchService(opt){var t=(opt.textContent+' '+opt.value).toLowerCase();if(t.indexOf('2300')>-1)return SERVICES[3];if(t.indexOf('2700')>-1||t.indexOf('paranormal')>-1)return SERVICES[4];if(t.indexOf('2100')>-1||t.indexOf('counselling')>-1)return SERVICES[2];if(t.indexOf('1700')>-1)return SERVICES[1];if(t.indexOf('501')>-1)return SERVICES[5];if(t.indexOf('1300')>-1)return SERVICES[0];return null}
function buildDropdown(sel,host){
var dd=el('div','bk-dd');var btn=el('button','bk-dd-btn');btn.type='button';btn.setAttribute('aria-expanded','false');
var list=el('div','bk-dd-list');list.hidden=true;
var items=[];
Array.prototype.forEach.call(sel.options,function(opt){var s=matchService(opt);if(!s)return;items.push({opt:opt,s:s});var b=el('button','bk-dd-opt',optHtml(s));b.type='button';b.addEventListener('click',function(){sel.value=opt.value;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));list.hidden=true;btn.setAttribute('aria-expanded','false');render()});list.appendChild(b)});
function render(){var cur=null;items.forEach(function(it,i){var on=it.opt.value===sel.value;list.children[i].classList.toggle('bk-sel',on);if(on)cur=it.s});if(!cur&&items.length)cur=items[0].s;if(cur)btn.innerHTML=optHtml(cur)+"<span class='bk-chev'>▾</span>"}
btn.addEventListener('click',function(){list.hidden=!list.hidden;btn.setAttribute('aria-expanded',String(!list.hidden))});
sel.addEventListener('change',render);dd.appendChild(btn);dd.appendChild(list);host.appendChild(dd);render();
}
var savedY=null;
function lockInit(page){
function apply(){if(!page.hidden){if(savedY===null)savedY=window.scrollY||0;document.documentElement.classList.add('bk-lock');document.body.classList.add('bk-lock');document.body.style.top=(-savedY)+'px'}else{document.documentElement.classList.remove('bk-lock');document.body.classList.remove('bk-lock');document.body.style.top='';if(savedY!==null){window.scrollTo(0,savedY);savedY=null}}}
new MutationObserver(apply).observe(page,{attributes:true,attributeFilter:['hidden']});apply();
}
function footerPills(){var map={insta:['Instagram','@kaali_astrotantra'],yt:['YouTube','@Kaali.AstroTantra'],wa:['WhatsApp Channel','रोज़ का मार्गदर्शन यहीं मिलेगा']};Object.keys(map).forEach(function(k){var a=document.querySelector('.social-pill.'+k);if(!a)return;var st=a.querySelector('.social-text strong');var sm=a.querySelector('.social-text small');if(st)st.textContent=map[k][0];if(sm)sm.textContent=map[k][1]})}
function bottomBar(){var bar=document.querySelector('.bottom-bar');if(!bar)return;var links=bar.querySelectorAll('a');if(links[0])links[0].classList.add('bb-call');if(links[1])links[1].classList.add('bb-wa')}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
