/* السبتية استيل — أدوات مشتركة */
function N(s){
  return (s||'').toString().toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g,'')
    .replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627')
    .replace(/\u0649/g,'\u064A')
    .replace(/\u0629/g,'\u0647')
    .replace(/[\u0660-\u0669]/g,function(d){return String.fromCharCode(d.charCodeAt(0)-1632)})
    .replace(/[^\u0621-\u064Aa-z0-9]+/g,' ')
    .trim();
}
function wa(name,code){
  var t='\u0627\u0644\u0633\u0644\u0627\u0645 \u0639\u0644\u064A\u0643\u0645\u060C \u0639\u0627\u064A\u0632 \u0623\u0639\u0631\u0641 \u0633\u0639\u0631: '+name+(code?' \u2014 \u0643\u0648\u062F: '+code:'');
  return 'https://wa.me/201000560528?text='+encodeURIComponent(t);
}
