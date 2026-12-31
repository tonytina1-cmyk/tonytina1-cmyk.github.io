/* Run with node tests/kawan-tour-discovery.cjs. No network or customer messages. */
const assert=require('node:assert/strict');
const k=require('../assets/kawan-concierge/concierge.js');
let n=0;
const check=(condition,label)=>{assert.ok(condition,label);n++};
const run=(qs,state={})=>qs.map(q=>{const result=k.makeReply(q,state,{Sanur:'Rp 350,000',Ubud:'Rp 500,000'});state=result.state;return result;});
const a=run(['Can you help plan a private Bali day tour?','Two adults and two children','Relaxed','Culture and rice terraces','Sanur','Compare Ubud and Uluwatu','Choose Ubud','10 Jan 2027','Full day','Review']);
check(a[0].state.planning,'planner starts from live quick button');
check(a[1].state.pax===4,'party count');check(a[1].state.groupNotes==='Two adults, two children','party composition');
check(a[2].state.plan.pace==='relaxed','pace');check(a[3].state.plan.interests.includes('culture'),'interest');
check(a[4].state.plan.base==='Sanur','pickup');check(a[4].answer.includes('Ubud'),'route tailored to interests');
check(a[4].answer.includes('comfortable'),'pace-aware itinerary');check(a[5].answer.includes('Uluwatu')&&a[5].switchChoices.length===2,'compare routes');
for(const x of a.slice(0,6))check(k.makeDraft(x.state)==='','no quote draft before selection');
check(a[6].state.tour==='Ubud'&&!a[6].state.planning,'explicit selection');
check(a[7].state.date==='10 Jan 2027','retained date');check(a[8].state.duration==='Full day (up to 10 hours)','duration');
const body=k.makeDraft(a.at(-1).state);
for(const part of ['Ubud','Sanur','4 (Two adults, two children)','relaxed','culture','Full day','10 Jan 2027'])check(body.includes(part),'handoff context '+part);
const b=run(['Recommend a day tour','2 adults','active','beaches and sunset','Nusa Dua','Other options','Choose East Bali']);
check(b[4].state.plan.recommended==='Uluwatu','coast recommendation');check(b[5].state.plan.recommended!=='Uluwatu','alternative');check(b[6].state.tour==='East Bali','other selection');
const c=run(['Recommend a day tour','I don’t know yet','I don’t know yet','I don’t know yet','I don’t know yet']);
check(c.at(-1).state.plan.awaiting==='choice','unknown details do not block');
const d=run(['Recommend a tour','Can I get a refund?']);check(d[1].answer.includes('can’t confirm'),'refund guard');
const e=run(['Recommend a tour','How much?']);check(e[1].answer.includes('five hundred thousand'),'published guide prices only');check(k.pickClip('How much?',e[1])==='tour-price-recorded','recorded voice exact match');
check(run(['Airport transfer to Sanur how much?'])[0].answer.includes('350,000'),'airport fare regression');
check(run(['Can we do Uluwatu day tour?','12 Jan','2 adults','Sanur','Review']).at(-1).state.tour==='Uluwatu','existing selected tour regression');
check(run(['Recommend a tour','Contact Budi'])[1].direct===true,'manual direct contact');
const i=run(['Recommend a tour','2 adults','relaxed','quiet countryside','Sidemen','East Bali']);
check(i[4].state.plan.base==='Sidemen'&&!i[4].state.tour,'pickup does not silently select tour');
check(i[5].state.tour==='East Bali','bare East Bali selection');
check(run(['Recommend a day tour','Nusa Penida'])[1].direct===true,'island trip escalation');
check(run(['Recommend a day tour','medical emergency'])[1].answer.includes('immediate danger'),'emergency precedence');

// Natural enquiries: reproduce Tony's private-preview report exactly.
for(const phrase of ['a tour for 2 adults staying in sanur','A private tour for 2 adults staying in Ubud','a tour for 2 adults from Ubud','day tour from Sanur','I want a tour for 4 people','tour please','a tour for a family based in Nusa Dua']){
 const first=run([phrase])[0];check(first.state.planning,phrase+' enters discovery');check(k.makeDraft(first.state)==='',phrase+' avoids premature draft');check(!/flight|airport/i.test(first.answer),phrase+' avoids airport question');
}
const natural=run(['a tour for 2 adults staying in sanur','relaxed','rice terraces and culture','Choose Ubud','10 Jan 2027','Full day','Review']);
check(natural[0].state.pax===2&&natural[0].state.place==='Sanur','exact phrase retains passenger and base');
check(natural[0].state.plan.awaiting==='pace','asks pace next');check(natural[2].state.plan.recommended==='Ubud','tailored route');
check(natural[3].state.tour==='Ubud','explicit selection');const naturalDraft=k.makeDraft(natural.at(-1).state);check(naturalDraft.includes('2 (2 adults)')&&naturalDraft.includes('Sanur'),'draft preserves original information');
for(const phrase of ['a Ubud tour for 2 adults staying in Sanur','Ubud day tour','a tour to Ubud','how much for a private day tour']){
 const first=run([phrase])[0];check(!first.state.planning&&first.state.mode==='tour','existing explicit tour '+phrase);
}
for(const phrase of ['Airport transfer for 2 adults staying in Sanur','hotel transfer from Ubud to Sanur']){
 const first=run([phrase])[0];check(!first.state.planning&&first.state.mode!=='tour','existing transfer '+phrase);
}

const conversational=run(['a tour for 2 adults staying in sanur','relaxed','culture and rice terraces','what will we see','how much walking','how long','can we have lunch','can we skip monkey forest','what will we see','what about Uluwatu','how much','what does that include','can we choose this','10 Jan 2027','Review']);
check(conversational[3].answer.includes('Monkey Forest'),'what to see');
check(conversational[4].answer.includes('walking distance'),'walking caveat');
check(conversational[5].answer.includes('traffic')&&conversational[5].answer.includes('Sanur'),'time responds to base');
check(conversational[6].state.notes.includes('Allow time for lunch and breaks'),'lunch preference');
check(conversational[7].state.notes.includes('Please avoid: Monkey Forest'),'exclude stop');
check(!conversational[8].answer.includes('Monkey Forest'),'excluded stop not resuggested');
check(conversational[9].state.plan.recommended==='Ubud'&&conversational[9].state.plan.discussed==='Uluwatu','alternative discussed without selection');
check(conversational[10].answer.includes('five hundred thousand')&&k.pickClip('how much',conversational[10])==='tour-price-recorded','exact standard guide clip');
check(conversational[11].answer.includes('Suzuki van'),'inclusions');
check(conversational[12].state.tour==='Uluwatu','this refers to recently discussed route');
for(const x of conversational.slice(0,12)){check(!k.makeDraft(x.state),'no early draft during follow-up');check(!/flight number|airport transfer/i.test(x.answer),'no airport leak');}
const replyDraft=k.makeDraft(conversational.at(-1).state);
for(const part of ['Sanur','Uluwatu','2 (2 adults)','Please avoid: Monkey Forest','Allow time for lunch and breaks','10 Jan 2027'])check(replyDraft.includes(part),'draft '+part);
const modifications=run(['Ubud day tour','what about Uluwatu','Keep Ubud','can we skip monkey forest','what will we see','actually make it active','add monkey forest','what will we see']);
check(modifications[1].state.pendingTour.target==='Uluwatu','switch pending');
check(modifications[2].state.tour==='Ubud','keep selected tour');
check(!modifications[4].answer.includes('Monkey Forest'),'exclusion persists');
check(modifications[5].state.notes.includes('Pace: active'),'pace correction');
check(!modifications[6].state.notes.includes('Please avoid: Monkey Forest'),'restore stop');
check(modifications[7].answer.includes('Monkey Forest'),'restored stop can be suggested');
check(run(['Ubud day tour','what about Uluwatu','Switch to Uluwatu'])[2].state.tour==='Uluwatu','explicit switch');

// Voice guidance is drawn from existing approved, archived recording mappings.
let voiceContext={};
for(const [phrase,key] of [['a tour for 2 adults staying in sanur','planner-pace'],['relaxed','planner-interest'],['culture and rice terraces','guide-Ubud'],['what will we see','guide-Ubud'],['how much walking','guide-walking'],['how long','guide-relaxed'],['can we have lunch','guide-lunch'],['can we skip monkey forest','guide-preferences'],['what about Uluwatu','guide-Uluwatu'],['how much','tour-price-recorded']]){
 const result=k.makeReply(phrase,voiceContext,{Sanur:'Rp 350,000'});voiceContext=result.state;
 check(k.recordedGuidance(phrase,result)===key,'recorded guidance '+phrase);
 check(!!k.clips[key]?.src&&k.clips[key].src.startsWith('/assets/kawan-concierge/audio/'),'public audio path '+key);
}
console.log(n+' tour-discovery assertions passed');
