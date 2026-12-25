/* Tells the rest of the page what has just happened, so sound can be added without touching anything else.
   Every message is a 'moment' event on document; detail.type says which one. Nothing here makes a sound.
     page   {page,id,tab}                       a page of the site opened: home, story, read, family, map, records, record, everyone
     scene  {story,screen,of,kind,how,last}     a story screen came up. screen 1 is the title. how: open, fwd, rev.
                                                kind: title, p text, q quotation, t dated entry, f old paper or photograph, x something to work through, end
     step   {story,screen,step,of,back}         one step inside an x screen (the wagon trip, the courthouse, and so on). step counts from 1
     leave  {story}                             the story player closed
     paper  {id}                                an old paper or photograph was opened large
     sheet  {open}                              the side panel with a person or a place opened or closed
     map    {what,year,...}                     the 3D map: start, stop, beat (a new caption), arrive (a birth or a line lands), open
     wagon  {stop}                              the 3D wagon has pulled up at a stop, counting from 1
   A 'turned' event on window, detail.upright true or false, comes from turn.js when the iPad is turned. */
window.tell=function(type,more){try{document.dispatchEvent(new CustomEvent('moment',{detail:Object.assign({type},more)}));}catch(e){}};
