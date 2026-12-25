/* LuJean's magazine: every word and every page, in order.
   To change a line, change the text between the quote marks and save.

   Each section has an opening page and then its pages. A page has a layout (lay) and a color (c):
     full    a photograph across the whole page, with the words in a block of color
     split   a photograph on one side, a panel of color on the other      side:'l' or 'r' is where the words go
     cut     one figure standing on flat color
     wide    a wide figure along the bottom
     row     several figures side by side, with names under them
     plate   one to three framed pictures on a white page, each with its caption
     clip    an old newspaper or paper, large
     band    a strip of an old paper across the top
     big     one very big number or word
     map     the 1906 wagon route       storm   the same map, close in, with the two windmills
     world   the world, with a line drawn to a place
     faces   family faces in a row
     say     words only
   Each page has an id; give a new page a new one.
   A page has one or more lines, which take turns on the page. Each stays up long enough to read slowly (see stay() in show.js).
     h  the headline      t  the sentence under it      q  who said it (for a quotation)
     hold:1               wait here until she touches the screen
     mark:[[x,y,w,h]]     run a highlighter over part of the picture (0 to 1 across, 0 to 1 down)
     z:[x,y,size]         move in on part of the photograph */
window.REELS=[
{title:'Welcome',card:0,pages:[
 {id:'hello',lay:'cut',c:'red',cut:'c-lujean',bg:'sun',d:'yellow',fw:.5,alt:'LuJean as a young woman',lines:[{h:'Hello, LuJean.'}]},
 {id:'made-for-you',lay:'row',panels:1,c:'yellow',bg:'fade',d:'gold',cuts:[['c-will','Will Berkley'],['c-beulah16','Beulah'],['c-parents','Your mother and daddy'],['c-dog','Daphne']],lines:[
  {h:'This magazine was made for you.',t:'It’s about the people you come from, and some things about them you may never have heard.'}]},
 {id:'nothing-to-do',lay:'say',c:'black',lines:[{h:'You don’t have to do anything.',t:'The pages turn by themselves, and there’s no hurry.'}]},
 {id:'touch-a-picture',lay:'cut',c:'blue',cut:'c-baby',bg:'sun',d:'sky',fw:.5,alt:'LuJean as a baby',lines:[
  {h:'If you’d like to stop and look at a picture, touch it.',t:'Touch it again and we’ll go on.'}]}]},

{title:'The Picture Show',sub:'Slaton, Texas, 1920',open:{id:'part-1',c:'red',cut:'c-dog',mid:1,bg:'sun',d:'yellow',fw:.45,alt:'Daphne as a girl, with a black dog'},pages:[
 {id:'highchair',lay:'split',c:'yellow',pic:'m-highchair',at:[.5,.36],side:'r',cap:'Daphne Berkley, about 1917',lines:[
  {h:'This is your mother, Daphne.',t:'She was born in Crowell, Texas, in February of 1917.'}]},
 {id:'floyds-wife',lay:'say',c:'black',lines:[{h:'Before she was two, her uncle Floyd lost his wife to pneumonia.'}]},
 {id:'beulah-goes',lay:'cut',c:'white',b:'black',cut:'c-beulah16',bg:'half',d:'red',fw:.34,snug:1,side:'r',cap:'Beulah, in 1916',lines:[
  {h:'So your grandmother Beulah picked up little Daphne and went to Slaton to be with him.',t:'Beulah was only eighteen.'}]},
 {id:'beulah-in-paper',lay:'band',c:'red',pic:'n-beulah',cap:'The Slaton Slatonite, January 31, 1919',lines:[
  {h:'It made the newspaper.',t:'This was printed the week they got there.'},
  {h:'“Mrs. Beulah Berkley and her daughter … arrived in Slaton Monday to be with her brother, F. V. Williams and his family for a while.”',q:'The Slaton paper',mark:[[.12,.05,.87,.16],[.055,.235,.268,.17],[.055,.42,.94,.155],[.055,.6,.94,.155],[.055,.785,.745,.165]]}]},
 {id:'that-daughter',lay:'cut',c:'yellow',cut:'c-daphne',bg:'half',d:'gold',fw:.48,snug:1,side:'l',cap:'Daphne',lines:[{h:'That daughter is your mother.'}]},
 {id:'santa-fe-engine',lay:'wide',c:'red',cut:'c-engine',bg:'fade',d:'ember',cap:'A Santa Fe engine',lines:[
  {h:'Your grandfather Will came four weeks later and went to work for the Santa Fe Railroad.',t:'This engine says A.T. & S.F. on the side.'}]},
 {id:'picture-show-business',lay:'clip',c:'black',pic:'n-name',side:'r',cap:'The Slaton Slatonite, November 12, 1920',lines:[
  {h:'Now here is the part you may not know.',t:'Floyd went into the picture show business.',mark:[[.09,.186,.89,.044],[.02,.23,.72,.044]]}]},
 {id:'seats-660',lay:'big',c:'yellow',bg:'fade',d:'gold',lines:[
  {pre:'In 1920 he and a partner, Mr. Selmon, put up a new brick theater with',big:'660',post:'seats.'}]},
 {id:'name-it',lay:'clip',c:'blue',pic:'n-name2',side:'l',cap:'The Slaton Slatonite, November 12, 1920',f:.2,lines:[
  {h:'They asked the whole town to name it.',t:'The prize was three months of picture shows, free.',mark:[[.03,.094,.95,.09],[.03,.176,.4,.09],[.17,.34,.81,.09]]}]},
 {id:'wilselma',lay:'big',c:'black',lines:[{pre:'They called it the',big:'Wilselma.',two:'<b>Wil</b><em>selm</em><b>a.</b>',post:'That looks like Williams and Selmon, run together.'}]},
 {id:'poem',lay:'clip',c:'white',pic:'n-poem',side:'r',cap:'From the same newspaper',f:.2,lines:[
  {h:'The newspaper’s own poet wrote it a poem.'},
  {h:'“With pride we bid you know we’ve built a modern future home for Slaton’s picture show.”',q:'A. L. Robertson',mark:[[.028,.2,.739,.07],[.028,.265,.84,.07],[.028,.33,.668,.07]]}]},
 {id:'airplane',lay:'band',c:'blue',pic:'n-poem2',cap:'From the same newspaper',lines:[
  {h:'“We sit you in an airplane, and thru the heavens soar.”',q:'A. L. Robertson',mark:[[.028,.49,.668,.22],[.028,.71,.739,.22]]}]},
 {id:'christmas-tree',lay:'clip',c:'green',pic:'n-xmas',side:'l',cap:'The Slaton Slatonite, December 10, 1920',f:.1,lines:[
  {h:'Then it was Christmas.',t:'Floyd said there would be Christmas trees up on the stage, and he’d open the doors to everybody in Slaton.'},
  {h:'“He has arranged for a special visit from Santa Claus on that night and wants all the little folks to be there to see him.”',q:'The Slaton paper',f:.95,mark:[[.4,.809,.58,.057],[.03,.86,.95,.057],[.03,.91,.95,.057],[.03,.961,.5,.039]]}]},
 {id:'christmas-eve',lay:'band',c:'red',ink:1,pic:'i-xmas',alt:'A newspaper headline: Christmas tree to be held at Wilselma Theatre',lines:[
  {h:'Your mother was three years old that Christmas Eve, and it was her uncle’s theater.'}]},
 {id:'fate-typed-pages',lay:'clip',c:'white',pic:'n-fate',side:'r',cap:'Your great-uncle Fate, writing in 1965',f:.45,lines:[{h:'Forty-five years later, your great-uncle Fate still remembered it.'}]},
 {id:'fate-line',lay:'band',c:'yellow',pic:'n-fate2',alt:'Part of the page Fate typed',lines:[
  {h:'“They operated a picture show on the north side of the square in Slaton in the fall of 1920.”',q:'Fate Williams, 1965',mark:[[.83,.155,.165,.1],[0,.26,.99,.1]]}]},
 {id:'talking-picture',lay:'clip',c:'black',pic:'n-1929',side:'l',cap:'The Slaton Slatonite, April 12, 1929',f:.5,lines:[
  {h:'And when Slaton got its first talking picture, in 1929, it played in that same building.',t:'Your mother was twelve.'}]},
 {id:'daphne-and-dog',lay:'split',c:'red',pic:'m-dog',at:[.4,.25],side:'r',cap:'Daphne and a good black dog',lines:[
  {h:'So your mother grew up in a town where her own uncle had built the picture show.'}]}]},

{title:'The Night They Burned the Windmills',sub:'West Texas, December 1906',open:{id:'part-2',c:'blue',cut:'d-mills',mid:1,bg:'snow',fw:.46,alt:'Two wooden windmills in the snow'},pages:[
 {id:'pearl-house',lay:'full',c:'yellow',pic:'m-pearl',at:[.5,1],side:'bl',bw:.926,cap:'Pearl and Beulah Williams',lines:[{h:'Let’s go back a little further, to your grandmother Beulah.'}]},
 {id:'white-dress',lay:'split',c:'red',pic:'m-pearl2',at:[.28,.5],pw:.52,side:'r',cap:'Pearl and Beulah Williams',lines:[{h:'Here she is, the little one in the white dress, with her sister Pearl.'}]},
 {id:'williams-family',lay:'wide',c:'yellow',cut:'c-williams',two:1,bg:'fade',d:'gold',cap:'The Robert Williams family',lines:[
  {h:'These are her folks.',t:'In 1906, when Beulah was six, they loaded a wagon and set out for New Mexico to start over.'}]},
 {id:'wagon-out',lay:'map',c:'blue',stop:0,lines:[{h:'They left Hamlin, Texas, late that summer.',t:'Two other families went with them.'}]},
 {id:'dim-road',lay:'say',c:'white',lines:[{h:'“This was wide open country. Our dim road led from one windmill to another.”',q:'Her brother Fate, who was nine'}]},
 {id:'roswell',lay:'map',c:'red',stop:2,from:1,lines:[{h:'They made it to Roswell.',t:'But Beulah’s mother didn’t like Roswell. She wanted to go home. So in December they turned the wagon around.'}]},
 {id:'sand-hills',lay:'big',c:'yellow',lines:[{pre:'It took all day, and four horses, to drag the wagons over the sand hills. They made',big:'four miles.'}]},
 {id:'snowstorm',lay:'storm',c:'black',stop:4,lines:[{h:'Then the snow came.',t:'They camped by two windmills, out on the open plain.'},
  {h:'“The horse that was tied to the wagon froze to death.”',q:'Fate'},
  {h:'“We had no fire wood to keep warm by, so we chopped down both windmills and burned them to keep warm.”',q:'Fate',stop:5}]},
 {id:'cowboy',lay:'map',c:'blue',stop:6,from:5,lines:[{h:'It snowed for three days.',t:'On the fourth, the sun came out, and a cowboy rode up and helped them find their horses.'}]},
 {id:'home-to-hamlin',lay:'map',c:'green',stop:9,from:8,lines:[{h:'They got home to Hamlin in January.',t:'Every one of the children was alive.'}]},
 {id:'hard-year',lay:'say',c:'black',lines:[{h:'It was a hard year.',t:'Beulah lost her mother that April and her father in August. She was seven. Her big brother Oscar took in the four youngest and raised them.'}]},
 {id:'will-and-beulah',lay:'plate',c:'white',pics:[['m-wedding','Will and Beulah, 1916'],['m-buggy','Will Berkley in the buggy']],lines:[{h:'And when she was sixteen, she married Will Berkley.'}]},
 {id:'two-windmills',lay:'cut',c:'blue',cut:'c-couple',bg:'half',d:'sky',fw:.5,snug:1,side:'l',cap:'Will and Beulah, later on',lines:[
  {h:'If they hadn’t burned those two windmills, there might have been no Beulah, no Daphne, and no you.'}]},
 {id:'remember-beulah',lay:'cut',c:'yellow',cut:'c-beulah',bg:'sun',d:'white',fw:.5,side:'r',cap:'Beulah Berkley',lines:[
  {h:'What do you remember about her?',t:'Tell somebody, or just think about her a while.',hold:1}]}]},

{title:'The Captain',sub:'Charleston, South Carolina, 1775',open:{id:'part-3',c:'green',pic:'m-coat',at:[.5,.3],fw:.5,alt:'The red and gold of a painted uniform'},pages:[
 {id:'ida-and-melvin',lay:'plate',c:'white',pics:[['m-ida','Ida and Melvin Purvis']],side:'l',lines:[
  {h:'Now your daddy’s side.',t:'These are his mother and father, Ida and Melvin Purvis.'}]},
 {id:'purvises-to-texas',lay:'say',c:'red',lines:[{h:'The Purvises came to Texas from Mississippi, and before that from South Carolina.'}]},
 {id:'captain-and-eliza',lay:'full',c:'yellow',pic:'m-purves',at:[.5,.12],side:'tl',bw:.31,cap:'Painted by Henry Benbridge',lines:[{h:'And this is Captain John Purves and his wife, Eliza.',t:'He spelled it with an E.'}]},
 {id:'captain',lay:'split',c:'red',pic:'m-captain',at:[.5,.2],side:'r',cap:'Captain John Purves',lines:[
  {h:'He came over from Scotland and fought in the American Revolution.',t:'That’s his uniform.'}]},
 {id:'eliza',lay:'split',c:'green',pic:'m-eliza',at:[.4,.2],side:'l',cap:'Eliza Purves',lines:[{h:'They were married early in 1775, when she was seventeen.'}]},
 {id:'winterthur',lay:'plate',c:'white',pics:[['m-purves','Painted by Henry Benbridge']],side:'r',lines:[{h:'Today the painting belongs to a museum in Delaware, called Winterthur.'}]},
 {id:'great-grandfather',lay:'say',c:'yellow',lines:[{h:'We think he was your great-great-great-great-grandfather.',t:'One link in that chain hasn’t been proved yet. The pages made for Sheryl say which one.'}]},
 {id:'captain-and-daddy',lay:'plate',c:'black',pics:[['m-captface','Captain John Purves'],['m-daddy','Your daddy']],square:1,lines:[
  {h:'Now look at your daddy.',t:'Do you see any of the captain in him?',hold:1}]}]},

{title:'Better Roads',sub:'Sangamon County, Illinois, 1836',open:{id:'part-4',c:'yellow',ink:'i-names',alt:'Old signatures in ink'},pages:[
 {id:'isaac',lay:'say',c:'black',lines:[{h:'One more from your daddy’s side.',t:'Isaac Teter lived in Illinois in 1836, and people there wanted better roads.'}]},
 {id:'road-petition',lay:'clip',c:'red',pic:'n-teter',side:'r',cap:'The real paper, August 1836',lines:[
  {h:'So he and about a hundred of his neighbors signed a paper asking the county to buy some road scrapers.'}]},
 {id:'isaac-signs',lay:'band',c:'green',pic:'n-isaac',tan:1,cap:'The real paper, August 1836',lines:[{h:'Here is Isaac, signing his name.',mark:[[.15,.06,.66,.5]]}]},
 {id:'six-names',lay:'clip',c:'white',pic:'n-teter',side:'l',cap:'The real paper, August 1836',f:.6,nums:[.235,.345,.47,.625,.75,.875],lines:[{h:'Now go down six names, and see who else wanted better roads.'}]},
 {id:'lincoln',lay:'band',c:'black',pic:'n-lincoln',tan:1,alt:'The signature of A. Lincoln',lines:[
  {h:'That’s Abraham Lincoln.',t:'He was twenty-seven. It would be another twenty-four years before he was elected president.',mark:[[.035,.36,.63,.4]]}]},
 {id:'knew-each-other',lay:'say',c:'yellow',inks:['i-isaac','i-lincoln'],lines:[{h:'They may well have known each other.',t:'Three years before this, Lincoln wrote out a deed for one of Isaac’s sisters and her husband.'}]},
 {id:'isaac-kin',lay:'say',c:'blue',lines:[{h:'And Isaac was very likely your great-great-great-grandfather.',t:'There’s one paper still to find.'}]}]},

{title:'You’re halfway through.',sub:'Stretch your legs. Get something to drink.',inter:1,open:{id:'halfway',c:'black'},pages:[]},

{title:'Sweetwater',sub:'Nolan County, Texas, 1938',open:{id:'part-5',c:'red',cut:'c-lj16',bg:'sun',d:'yellow',fw:.43,alt:'LuJean, from the yearbook'},pages:[
 {id:'baby',lay:'full',c:'red',pic:'m-baby',at:[.46,.13],side:'br',bw:.37,cap:'LuJean Purvis',lines:[
  {h:'And here you are.',t:'You were born in Sweetwater, Texas, in 1938.',z:[.98,.12,1.14]},
  {h:'You still don’t look too sure about the photographer.',z:[.98,.17,1.36]}]},
 {id:'four-children',lay:'plate',c:'white',pics:[['m-four','Daphne with Jimmy, Donna, LuJean and Glenda']],side:'r',lines:[{h:'Your mother with all four of you.',t:'Jimmy, Donna, you, and Glenda.'}]},
 {id:'sang-together',lay:'say',c:'yellow',lines:[{h:'Donna used to talk about how much fun it was when the four of you sang together.'}]},
 {id:'jimmy',lay:'split',c:'blue',pic:'m-jimmy',at:[.4,.35],side:'l',cap:'Jimmy',lines:[
  {h:'Jimmy was in the high school boys’ quartet, too.',t:'In 1953 they sang at the Blue Bonnet Hotel.'}]},
 {id:'what-did-you-sing',lay:'say',c:'red',lines:[{h:'What did you sing?',t:'If you remember one, go ahead and sing it.',hold:1}]},
 {id:'pilots',lay:'split',c:'red',pic:'m-wasp',at:[.5,0],side:'r',cap:'Women pilots of the Second World War',lines:[
  {h:'When you were four, the pilots came to town.',t:'Young women from all over the country came to Sweetwater to learn to fly the Army’s planes.'}]},
 {id:'wings-1074',lay:'big',c:'yellow',bg:'fade',d:'gold',lines:[{pre:'In all,',big:'1,074',post:'of them earned their wings, almost all of them at Avenger Field, just outside of town.'}]},
 {id:'pilots-land',lay:'full',c:'black',pic:'m-wasp3',at:[.5,.14],side:'r',bw:.47,cap:'Women pilots of the Second World War',lines:[
  {h:'One day in April of 1943, a big group of them flew in from Houston.',t:'People parked along Highway 80 for two miles each way, just to watch.'}]},
 {id:'town-pool',lay:'say',c:'blue',lines:[{h:'They swam in the town pool, too, and got their boots shined downtown.'}]},
 {id:'see-a-pilot',lay:'split',c:'yellow',pic:'m-wasp3b',at:[.4,0],side:'l',cap:'Women pilots of the Second World War',lines:[
  {h:'You were a little girl then. Did you ever see one of them?',t:'If anybody is sitting with you, tell them about it.',hold:1}]},
 {id:'yearbook',lay:'plate',c:'white',pics:[['m-lj16','From the yearbook']],side:'r',lines:[{h:'And here you are again, in the yearbook.'}]},
 {id:'junior-princess',lay:'split',c:'red',pic:'m-princess',at:[.45,.3],side:'l',cap:'“Junior princess, Lu Jean Purvis”',lines:[
  {h:'You were junior princess.'},{h:'Just look at all the cloth in that skirt.'}]},
 {id:'don-stone',lay:'cut',c:'blue',cut:'c-lujean',bg:'sun',d:'sky',fw:.5,side:'r',cap:'LuJean',lines:[{h:'And there was a young man named Don Stone.'}]}]},

{title:'If Ever Two Were One',sub:'Don and LuJean',open:{id:'part-6',c:'blue',cuts:['c-don15','c-lujean'],bg:'sun',d:'sky',alt:'Don and LuJean'},pages:[
 {id:'don-1944',lay:'cut',c:'yellow',cut:'c-donboy',bg:'half',d:'gold',fw:.5,snug:1,side:'l',cap:'Don Stone, 1944',lines:[{h:'Here he is in 1944.',t:'He was about seven, and still growing into those teeth.'}]},
 {id:'don-football',lay:'cut',c:'white',b:'black',cut:'c-don',bg:'half',d:'blue',fw:.5,side:'r',cap:'Don Stone',lines:[{h:'And here he is grown, in his football uniform.',t:'Look at those stripes.'}]},
 {id:'sixty-one-years',lay:'big',c:'red',cut:'c-don15',cap:'Donald Stone, in the yearbook',lines:[{pre:'He was born twenty-five miles from you, and you were married for',big:'sixty-one',post:'years.'}]},
 {id:'bart-family',lay:'plate',c:'white',pics:[['m-bart3','Iva, Bart and James LaRue']],side:'l',lines:[{h:'This is Don’s cousin, Bart LaRue, with his mother and daddy.'}]},
 {id:'star-trek',lay:'split',c:'black',pic:'m-empire',at:[.1,0],side:'r',cap:'Bart LaRue, at the microphone',lines:[
  {h:'Bart went out to California and got on television.',t:'Here he is with a microphone, in Star Trek.'}]},
 {id:'stone-ring',lay:'say',c:'blue',ring:1,lines:[{h:'You can hear him in it, too.',t:'In one famous episode there’s a big stone ring that talks. It’s called the Guardian of Forever, and the voice is Bart’s.'}]},
 {id:'watch-bart',lay:'cut',c:'yellow',cut:'c-bart',bg:'half',d:'red',fw:.44,side:'r',cap:'Bart LaRue',lines:[{h:'Did you and Don ever watch him?',t:'If you remember Bart, tell somebody about him.',hold:1}]},
 {id:'bradstreet',lay:'say',c:'black',lines:[{h:'More than three hundred and fifty years ago, a woman named Anne Bradstreet wrote a poem to her husband.',t:'It starts like this.'}]},
 {id:'the-poem',lay:'say',c:'red',poem:1,lines:[{h:'“If ever two were one, <br>then surely we. <br>If ever man were <br>loved by wife, <br>then thee.”',q:'Anne Bradstreet'}]},
 {id:'first-poet',lay:'big',c:'white',lines:[{pre:'She was the',big:'first poet',post:'in America to have a book printed. And she may be your own great-grandmother, ten greats back.'}]},
 {id:'don-candle',lay:'split',c:'black',pic:'m-sundae',at:[.6,.25],side:'l',cap:'Don',lines:[{h:'And here’s Don again, with a candle in his ice cream.',t:'Stay here as long as you like.',hold:1}]}]},

{title:'Sheryl, Syndi and Jeff',sub:'And a long way from Sweetwater',open:{id:'part-7',c:'yellow',cuts:['c-syndi','c-sheryl','c-jeff'],bg:'fade',d:'gold',alt:'Sheryl, Syndi and Jeff'},pages:[
 {id:'three-children',lay:'plate',c:'white',turns:1,pics:[['m-one','LuJean and Sheryl, 1957'],['m-two','LuJean with Syndi and Sheryl'],['m-fam','All five of you']],lines:[
  {h:'Sheryl came first, in Springfield, Missouri, in 1957.'},
  {h:'Then Syndi, in Jacksonville, Florida, in 1960.'},
  {h:'And then Jeff.',t:'Everybody’s dressed up, and that’s a shiny car behind you.'}]},
 {id:'three-hats',lay:'cut',c:'red',cut:'c-hats',mid:1,bg:'sun',d:'yellow',fw:.48,side:'r',alt:'Four people in 1969, three of them in straw hats',lines:[{h:'This was 1969.',t:'Four people, and only three hats.'}]},
 {id:'germany-hong-kong',lay:'world',c:'blue',lines:[{h:'You and Don didn’t stay put.',t:'In 1996 you were living in Germany.',to:'germany'},
  {h:'And by 2002 you were in Hong Kong.',t:'That’s eight thousand miles from Sweetwater.',to:'hongkong'}]},
 {id:'farther',lay:'say',c:'yellow',lines:[{h:'Your people crossed the plains in a wagon. You went a good deal farther.'}]},
 {id:'syndi-dog',lay:'cut',c:'red',cut:'c-syndi2',bg:'sun',d:'yellow',fw:.54,side:'r',cap:'Syndi',lines:[{h:'Here is Syndi, with a little dog in her arms.'}]},
 {id:'jeff-banjo',lay:'cut',c:'green',cut:'c-banjo',bg:'sun',d:'leaf',fw:.5,side:'l',cap:'Jeff',lines:[{h:'Here is Jeff, playing the banjo.'}]},
 {id:'sheryl-nurse',lay:'split',c:'white',pic:'m-nurse',at:[.5,0],side:'l',cap:'Sheryl',lines:[{h:'And here is Sheryl, in her nurse’s cap.',t:'She built the family tree that this magazine started from.'}]}]},

{title:'All These People',sub:'And you in the middle',open:{id:'part-8',c:'black',wall:['f-28','f-25','f-30','f-15','f-7','f-24','f-14','f-29','f-lujean','f-48','f-26','f-60'],alt:'Family faces'},pages:[
 {id:'this-is-you',lay:'split',c:'red',up:1,pic:'m-you',at:[.5,.3],side:'r',alt:'LuJean',lines:[{h:'This is you.'}]},
 {id:'mother-and-daddy',lay:'faces',c:'yellow',up:1,faces:[['f-7','Daphne'],['f-6','Don Purvis']],lines:[{h:'Your mother and your daddy stand behind you.'}]},
 {id:'four-grandparents',lay:'faces',c:'blue',up:1,faces:[['f-14','Will'],['f-15','Beulah'],['f-12','Melvin'],['f-13','Ida']],lines:[{h:'Their mothers and fathers stand behind them.',t:'Will and Beulah. Melvin and Ida.'}]},
 {id:'eight-greats',lay:'faces',c:'red',up:1,faces:[['f-28','Lewis'],['f-29','Ruth'],['f-30','Robert'],['f-31','Frances'],['f-24','James'],['f-25','Nancy'],['f-26','David'],['f-27','Mary']],lines:[{h:'And theirs.',t:'Lewis and Ruth, Robert and Frances, James and Nancy, David and Mary.'}]},
 {id:'on-back',lay:'faces',c:'green',up:1,faces:[['f-60',''],['f-61',''],['f-62',''],['f-192',''],['f-193',''],['f-48','']],lines:[{h:'And on back, past the farmers and the preachers, and maybe the captain.',t:'Sheryl’s tree has the names of more than eighty of your grandparents, going back three hundred years.'}]},
 {id:'goes-on',lay:'row',c:'yellow',edge:1,bg:'fade',d:'gold',cuts:[['c-syndi','Syndi'],['c-sheryl','Sheryl'],['c-jeff','Jeff']],lines:[{h:'And then it comes to you, and goes on.',t:'Sheryl, Syndi and Jeff. Adam, Janna, Ryan, Natasha and Benjamin. And all of their children.'}]},
 {id:'lujean-and-benjamin',lay:'full',c:'red',pic:'m-xmas',at:[.6,.12],side:'bl',bw:.42,cap:'LuJean and Benjamin',lines:[{h:'If you took any one of those people away, this picture wouldn’t be here.'}]},
 {id:'thank-you',lay:'cut',c:'yellow',cut:'c-xmas',mid:1,bg:'sun',d:'white',fw:.5,side:'r',cap:'LuJean and Benjamin',lines:[{h:'Thank you for reading, LuJean.'}]}]}
];

/* the closing credits: name, part played */
window.CAST=[
 ['Daphne Berkley','Your mother'],
 ['Floyd Williams','The picture show man'],
 ['Santa Claus','Himself, by special arrangement'],
 ['Will and Beulah Berkley','Your grandparents'],
 ['Fate Williams','The one who wrote it all down'],
 ['Two windmills','Themselves'],
 ['Melvin and Ida Purvis','Your other grandparents'],
 ['Captain John Purves','The captain'],
 ['Eliza Pritchard','The captain’s wife'],
 ['Isaac Teter','The man who wanted better roads'],
 ['Abraham Lincoln','He signed six lines down'],
 ['Oril “Don” Purvis','Your daddy'],
 ['Jimmy, Donna, LuJean and Glenda','The singers'],
 ['The women of Avenger Field','Themselves'],
 ['Don Stone','Himself'],
 ['Sheryl, Syndi and Jeff','The children'],
 ['A black dog and a gray one','Good dogs'],
 ['LuJean Purvis Stone','The cover girl']
];
