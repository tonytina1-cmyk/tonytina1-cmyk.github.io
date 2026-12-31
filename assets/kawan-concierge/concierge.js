/* Kawan public concierge. Aggregate event counts only; no chat or form data sent to analytics. */
(() => {
  'use strict';
  const clips = {"hello":{"text":"Hello! Lovely to meet you. Are you planning a Bali holiday, or are you already here?","mouth":"00001222200000002221200112101222222001211010022211211011110001221222112211101000100000000000"},"fare":{"text":"Please get the final price directly from Budi before confirming. I cannot verify a live quote here.","mouth":"00000000000222200000001210012202222200222002220012011011010101201101100000000210211210221102222111221001210122100000000000000000022222010000000000000001100120000"},"pickup":{"text":"For an airport pickup, please send your arrival date, flight number, number of guests and accommodation. Budi will confirm the meeting instructions.","mouth":"0000000000022102201210010022100000021012211222222212202222000022001022220220000220110010212112101210000000002212122012110022210220110111000000120002111000000000"},"dropoff":{"text":"For an airport drop-off, please share your hotel, flight date, departure time and whether the flight is domestic or international. Budi can suggest a pickup time.","mouth":"0000022222112102220000220120000220022212222200100222000000000000222001220000001102101022211000210121120120012200010000001010011000012222101011110011100000000222222001202200000000122101010120012210"},"return":{"text":"For a return transfer, please provide both journey dates and times, along with the pickup and destination for each leg.","mouth":"0000000022222002210121002221000122002212221002210022210122000010012100000000002222112100001220010022201100100000001000110000011000000000"},"budi":{"text":"Of course. Use the WhatsApp Budi button to send him your question directly.","mouth":"0000000210122100000000122211222221002200220121211220000101100110111002000110122100010000000"},"unknown":{"text":"I don't have a prepared spoken answer for that yet. Please use the written chat or ask Budi directly.","mouth":"000000222222201002022200002111121002220110210222000000001200010121101001220012221220001011101221001000000000"},"sanur":{"text":"I have added more detail in the chat for you to read. My spoken guidance is prepared in advance, while Budi can confirm the final arrangements.","mouth":"002220002222001220220122101010022000222101111100000000000000000222000220211222121000000100212110022000002211202021102100221202211111000100000"}};
  // The words displayed in chat are also the transcript for these clips.
  const guideLines=Object.freeze({
    sanur:'The one-way airport transfer to Sanur has a guide fare of 350,000 rupiah. Ask Budi on WhatsApp to confirm your final price.',
    meeting:'At Bali Airport, after collecting your luggage and clearing customs if arriving internationally, head to the public arrivals meeting area. Follow the meeting instructions Budi sends for your booking. If you cannot find your driver, stay in the arrivals area and WhatsApp Budi so he can direct you.',
    quote:'For an airport transfer quote, send Budi your travel date, hotel, passenger count and luggage. Add your flight number if you know it. You can ask for a quote on WhatsApp.',
  });
  const addedGuideClips=Object.freeze({"sanur-guide":{"text":"The one-way airport transfer to Sanur has a guide fare of 350,000 rupiah. Ask Budi on WhatsApp to confirm your final price.","mouth":"0000000000122222222222222222210000222210002222000001222110000012222221000022210000222211112222221111112110001121100012222200000000222222210100112210000000001211121111112210011111100001100000110011222100111111001100000111222210000000000000000000000000022221100011122100122222111221111122200000122210000001110000122110000122211111222100012211111111000011222222210000000000000000000000000000111111","frameStep":0.025},"quote-guide":{"text":"For an airport transfer quote, send Budi your travel date, hotel, passenger count and luggage. Add your flight number if you know it. You can ask for a quote on WhatsApp.","mouth":"0000000000000000000000002222221111001222100022211001122211000012210000001222221100000000000000000012221111111111110011111111112222222210000011221112221001221110000000011100122211110012210011110011100012222111111000000111111111122111112211000000000000000000000000000001222200002221000012222210000000111111122222211001100000111111111222111222100000000000000000000000000000000011000122112222111000122222210000001222221000001111111112221000002222000","frameStep":0.025}});
  for(const [key,spec] of Object.entries(addedGuideClips))clips[key]=spec;
  const sanurGuideFare='Rp 350,000';
  const meetingIntent=/\b(?:meeting (?:point|place|instructions)|where (?:do|should|can|will) (?:we|i) meet|meet (?:my|our|the) driver|driver meet|(?:find|locate) (?:my|our|the) (?:airport )?driver|(?:missing|lost) (?:my|our|the) driver|where (?:is|are) (?:my|our|the) (?:airport )?driver(?=.*\b(?:airport|arrival|arrivals|dps|ngurah rai)\b))\b/i;
  const quoteIntent=/\b(?:quote|what.*need|what.*details|no flight number)\b/i;
  const guideReply=(state,answer,clip,extra={})=>({state,answer,clip,...extra});
  const phone = '6285738148276';
  const kawanEvents=new Set(['kawan_open','kawan_question','kawan_unanswered','kawan_voice_start','kawan_voice_failure','kawan_review','kawan_whatsapp_handoff']);
  function quoteUrl(body){return 'https://api.whatsapp.com/send?phone='+phone+(body?'&text='+encodeURIComponent(body):'');}
  function emitKawan(event){
    if(!kawanEvents.has(event)||typeof window==='undefined'||!['www.tbtbalitours.com','tbtbalitours.com'].includes(window.location.hostname)||typeof window.gtag!=='function')return;
    window.gtag('event',event,{page_path:window.location.pathname,transport_type:'beacon'});
  }
  const numbers = 'one two three four five six seven eight nine ten'.split(' ');
  const priceIntent = /\b(how much|price|fare|rate|cost|costs|pricing)\b/i;
  const returnIntent = /\b(return|round[ -]?trip|both ways|two[ -]?way)\b/i;
  const departureIntent = /\b(departure|drop[ -]?off at (?:the )?airport|to (?:the |bali |denpasar )?airport|to dps)\b/i;
  const arrivalIntent = /\b(arrival|pick[ -]?up (?:from|at) (?:the )?airport|from (?:the |bali |denpasar )?airport|from dps|airport(?: transfer)? to)\b/i;
  const needsHuman = /\b(cancel|refund|deposit|payment|availability|available|confirm my booking|already booked|guarantee|delayed|late|missing driver|can't find (?:my|the) driver)\b/i;
  const extraRoute = /\b(per person|per passenger|harbou?r|port|ferry|via|stopover|extra stop|child seats?|booster|wheelchair|accessibility)\b/i;
  const months='Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';
  function partySize(q) {
    const unit=String.raw`(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)`;
    const value=s=>numbers.includes(s.toLowerCase())?numbers.indexOf(s.toLowerCase())+1:Number(s);
    const list=[...q.matchAll(new RegExp(unit+String.raw`\s+(adults?|kids?|children|child|infants?)\b`,'gi'))];
    const explicit=q.match(new RegExp(unit+String.raw`\s+(?:people|pax|guests|passengers|travellers|travelers|of us)\b`,'i'))||q.match(new RegExp(String.raw`\b(?:we are|party of|group of)\s+`+unit+String.raw`\b`,'i'));
    if(explicit)return value(explicit[1]);
    if(list.length)return list.reduce((sum,m)=>sum+value(m[1]),0);
    return null;
  }
  function routeMention(q,rates){
    const matches=Object.keys(rates).filter(name=>name.toLowerCase().split(' / ').some(part=>new RegExp('\\b'+part+'\\b','i').test(q)));
    return {single:matches.length===1?matches[0]:'',ambiguous:matches.length>1};
  }
  const airportVia=/\s*(?:,\s*)?(?:via|with (?:a|an|one)?\s*(?:quick\s+)?stop (?:at|in))\s+/i;
  const onward=/\s*(?:,\s*)?(?:(?:and\s+)?then\b(?:\s+(?:continue|head|go))?(?:\s+on)?(?:\s+(?:to|onto|at|in))?|before\s+(?:(?:continuing|heading|going)\s+(?:on\s+)?to|reaching)|and\s+on\s+to)\s+/i;
  const routeStart=/\b(?:(?:bali |denpasar )?airport|ngurah rai(?: airport)?|dps)(?: pickup| transfer)?\s*(?:[,;:]\s*)?(?:to|via|then)\s+/i;
  function placeText(raw){
    const plain=String(raw||'').replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim();
    const title=plain.replace(/^(?:a quick stop (?:at|in) |(?:stop|stopping) (?:at|in) |(?:head|go|continue) (?:on )?to |to )/i,'')
      .split(/\s+(?=for\s+(?:\d|one\b|two\b|three\b|four\b|five\b|six\b)|(?:on|at)\s+\d|with\s+(?:\d|\bno\b)|could you\b|please\b|how much\b|what(?: is|'s) the (?:price|fare|cost))/i)[0]
      .replace(/\s+(?:please|thanks)$/i,'').replace(/[.!?,;:]+$/g,'').trim().slice(0,85);
    const readable=title.replace(/\blucky day\b/ig,'Lucky Day');
    return readable.replace(/^\p{L}/u,m=>m.toUpperCase());
  }
  function airportRoute(q,prior){
    if(prior?.stops?.length&&!/\b(?:via|then|with (?:a |one )?stop)\b/i.test(q)&&/\b(?:go (?:straight|direct)|straight to|direct(?:ly)? (?:from|to)|no (?:extra )?stops?)\b/i.test(q)){
      const destination=placeText(q.match(/\b(?:direct(?:ly)?|straight)\s+to\s+(.+)/i)?.[1])||prior.destination;
      return {destination,stops:[]};
    }
    if(prior?.stops?.length&&/\b(?:skip|remove|drop) (?:the )?(?:stop|supermarket)\b/i.test(q)){
      const index=/\bsupermarket\b/i.test(q)?prior.stops.findIndex(stop=>/supermarket/i.test(stop)):prior.stops.length===1?0:-1;
      if(index>=0)return {destination:prior.destination,stops:prior.stops.filter((_,i)=>i!==index)};
    }
    const start=q.match(routeStart);
    const raw=start?q.slice(start.index+start[0].length):'';
    if(raw&&!/\b(?:which|what)\s+(?:route|place)\b/i.test(raw)){
      const parts=raw.split(onward).map(placeText).filter(Boolean);
      if(parts.length>=2)return {destination:parts.at(-1),stops:parts.slice(0,-1).slice(0,4)};
      const via=raw.split(airportVia);
      if(via.length>=2){
        const destination=placeText(via.shift());
        const stops=via.map(placeText).filter(Boolean).slice(0,4);
        if(destination&&stops.length)return {destination,stops};
      }
      if(/\bairport(?: pickup)?\s+via\b|\bdps\s+via\b/i.test(start[0])){
        const viaDestination=raw.match(/^(.+?)\s+to\s+(.+)$/i);
        if(viaDestination&&placeText(viaDestination[1])&&placeText(viaDestination[2]))return {destination:placeText(viaDestination[2]),stops:[placeText(viaDestination[1])]};
      }
    }
    if(prior?.stops?.length){
      const final=q.match(/^(?:actually[, ]+)?(?:change (?:the )?(?:final destination|drop[ -]?off) to|make the (?:final destination|drop[ -]?off)|drop (?:us|me) (?:off )?in|finish in)\s+(.+)$/i);
      if(final&&placeText(final[1]))return {destination:placeText(final[1]),stops:prior.stops};
      const pin=q.match(/^https?:\/\/[^\s<>"']+$/i);
      const compact=prior.awaiting==='branch'&&/^[\p{L}][\p{L}'’ .-]{1,44}$/u.test(q)&&! /\b(?:how|what|quote|fare|book|maybe|a few|not|sure|yes|no|ok|skip|unsure|one|two|three|four|five|six|seven|eight|nine|ten|passengers?)\b/i.test(q)&&!unknownTripDetail.test(q)&&!routeSummaryIntent.test(q)?q:'';
      const branch=q.match(/^(?:the\s+)?(?:supermarket|stop|branch)(?:\s+is|\s+at|\s*:)+\s*(.{2,85})$/i);
      if(pin||branch||compact){
        const label=prior.stops[0].split(' (map pin:')[0];
        const stop=pin?label+' (map pin: '+pin[0].slice(0,150)+')':label+', '+placeText(branch?.[1]||compact);
        if(stop)return {destination:prior.destination,stops:[stop,...prior.stops.slice(1)]};
      }
    }
    if(prior?.area&&prior.direction==='Airport arrival pickup'){
      const stop=q.match(/^(?:can we|could we|please|we need to|we want to)\s+stop (?:at|in)\s+(.+)/i);
      if(stop&&placeText(stop[1]))return {destination:prior.destination||prior.area,stops:[placeText(stop[1])]};
    }
    return null;
  }
  const unknownTripDetail=/^(?:(?:i |we )?(?:don['’]?t know|do not know|haven['’]?t decided|not sure)(?: (?:yet|right now))?|skip(?: (?:that|it|for now))?)\s*[.!?]*$/i;
  const routeSummaryIntent=/\b(?:summari[sz]e|summary|recap|what (?:have you got|have you noted)|read (?:it|that) back)\b/i;
  function travelProgress(state){
    const stops=state.stops||[];
    const route=['Bali airport',...stops,state.destination||state.area].filter(Boolean).join(' → ');
    const known=[state.date&&'Travel date: '+state.date,state.pax&&'Passengers: '+state.pax,state.flight&&'Flight: '+state.flight].filter(Boolean);
    const skipped=state.skipped||{};
    let key='',question='';
    const branch=stops.find(stop=>/^(?:Lucky Day(?: supermarket)?|(?:a |the )?supermarket)$/i.test(stop));
    if(branch&&!skipped.branch){key='branch';question='Which '+branch.replace(/^a /i,'')+' branch would you like to stop at? A map pin is fine, too.';}
    else if(!state.date&&!skipped.date){key='date';question='What date do you arrive?';}
    else if(!state.pax&&!skipped.pax){key='pax';question='How many passengers are travelling?';}
    state.awaiting=key;
    return {route,known,question};
  }
  const tourPromptClips=Object.freeze({"tour-date":{"text":"What date would you like to travel? Please include the month and year.","src":"/assets/kawan-concierge/audio/kawan_0477.mp3","mouth":"00000011001111111101111100001111100000011000110011110011111111000111011111110000000","frameStep":0.06},"tour-pickup":{"text":"What is your exact pickup location? A hotel or villa name helps avoid confusion.","src":"/assets/kawan-concierge/audio/kawan_0479.mp3","mouth":"0000000001101001111101100100011110010110111100001011011111000111001110000001000100111000000000011000","frameStep":0.06},"tour-guests":{"text":"How many adults and children will be travelling? Please include the children's ages if relevant.","src":"/assets/kawan-concierge/audio/kawan_0478.mp3","mouth":"001111111100000000111110001000110111110100111111100000011110001001101001111110011011100001001111111000","frameStep":0.06}});
  Object.assign(clips,tourPromptClips);
  clips["uluwatu-tickets"]={"text":"For your uluwatu day tour, ask Budi to confirm transport, tickets, timing and any extra charges. Inclusions depend on the specific booking.","src":"/assets/kawan-concierge/audio/kawan_0100.mp3","mouth":"00000000000001111111011111111101110001111100000000111100000111111100110111001110011100000000000110110000000000000111111110001110111110111011101110001101110111100101110111001100001001001000","frameStep":0.06};
  clips["ubud-full-recorded"]=Object.freeze({"text":"For a Ubud day tour, please tell Budi about culture, temples or countryside stops. He can check the available options and give you a current quote. What date would you like to travel? Please include the month and year.","src":"/assets/kawan-concierge/audio/budi-ubud-reply-v1.mp3","mouth":"00000011110101101110111111000000001100111100111111111000111001110011001110001110111000110011100000000001111101110011111111111000100000000111001110001100000000000110001110011001111000001111000000000000000111100111111100000110001111100000","frameStep":0.06});
  Object.assign(clips,{"uluwatu-sunset":{"text":"For your Uluwatu day tour, ask Budi to confirm transport, tickets, timing and any extra charges. Inclusions depend on the specific booking. What date would you like to travel? Please include the month and year.","src":"/assets/kawan-concierge/audio/budi-uluwatu-sunset-v1.mp3","mouth":"0000000000000111111101111110010111000111110000000001110000011011110011001000110001110000000000011011000000000000011111110000110011111001101110110000000011011100010110000000010000000000000000000000011000111001100111100000111100000000000000011110001111110000000000111110000000","frameStep":0.06},"uluwatu-tour":{"text":"For a Uluwatu day tour, please tell Budi about coastal viewpoints, beaches or temple stops. He can check the available options and give you a current quote. What date would you like to travel? Please include the month and year.","src":"/assets/kawan-concierge/audio/budi-uluwatu-tour-v1.mp3","mouth":"00000000011100111110001111100001100111111000000000000111000011111110010011110111110000010011001001111000000001100111001110011011001110000000000000001111101100111111111100110001110000000000000111000011110001110000000000000000000011001111001100111100001101100000010000000011110011111110000110001111110000000","frameStep":0.06},"kintamani-tour":{"text":"For a Kintamani day tour, please tell Budi about scenic views and the stops you would most like to include. He can check the available options and give you a current quote. What date would you like to travel? Please include the month and year.","src":"/assets/kawan-concierge/audio/budi-kintamani-tour-v1.mp3","mouth":"0000110110001111111110111001111000000110001110110111111100011100001111000000000001001001100001100110011000000011000000111001100110111110011001100000000000000000111100010001101001110000110000000000011000111001100111100000111100000000000000011110001111110000000000111110000000","frameStep":0.06},"sidemen-tour":{"text":"For a Sidemen day tour, please tell Budi about scenery and a relaxed countryside itinerary. He can check the available options and give you a current quote. What date would you like to travel? Please include the month and year.","src":"/assets/kawan-concierge/audio/budi-sidemen-tour-v1.mp3","mouth":"0000000011110111011111100111110000001110000110011011111101110000111111111101001110001100000110000001111111100000000110111000110011111111111100110000000000000000000110000111000000000011000111100100111100000110100000001000000011110001111111000011000111110000000","frameStep":0.06},"east-bali-tour":{"text":"For a East Bali day tour, please tell Budi about your preferred sights and a comfortable travel pace. He can check the available options and give you a current quote. What date would you like to travel? Please include the month and year.","src":"/assets/kawan-concierge/audio/budi-east-bali-tour-v1.mp3","mouth":"0000000000111111011000011111101110011111000000001110011111011011111111110011110110110011110000111111101101111110011111011100000000000011101101111111111011001111000011111011001111110111100011100000000000000000011000111001100111100000111100000000000000011110001111110000000000111110000000","frameStep":0.06}});
  // Existing approved Budi recordings. Full playback only for exactly matching spoken messages.
  Object.assign(clips,{"tour-choose-recorded":{"text":"Happy to help. Which tour or experience would you like to enquire about? We can choose that first, then collect the date and pickup details.","src":"/assets/kawan-concierge/audio/kawan_addon_20261115_017.wav","mouth":"00000000011010111111000000001101001111011111100100010001110011011111100000111110011111111100000000001110011011001110110001110011111100100000001100000011100000","frameStep":0.06},"tour-review-recorded":{"text":"Your enquiries are ready to review. Nothing is booked or sent until you choose to contact Budi.","src":"/assets/kawan-concierge/audio/kawan_booking_20261118_021.wav","mouth":"0000000111111101111100111101001111001110000000111001111100111000011111111001110110111001100101111100010111100000000","frameStep":0.06}});
  const dayTourIntent=/\b(?:day tours?|day trips?|private tours?|sightseeing|private driver(?: for (?:the day|a day|(?:up to )?10 hours))?|half[ -]day (?:tour|trip)|full[ -]day (?:tour|trip)|ubud tour|uluwatu tour|east bali tour|sidemen tour|kintamani tour)\b/i;
  const fireShow=/\b(?:kecak|fire (?:show|dance))\b/i;
  const uluwatuOuting=q=>/\buluwatu\b/i.test(q)&&(/\btemple\b/i.test(q)||/\bsunset\b/i.test(q)||fireShow.test(q));
  const tourAreas=[
    ['Ubud',/\b(?:ubud|tegallalang|monkey forest)\b/i,'For an Ubud day, you could pair the Monkey Forest with the Tegallalang rice terraces.'],
    ['Uluwatu',/\b(?:uluwatu|melasti|kecak)\b/i,'For an Uluwatu day, the temple is a good anchor; you could add a beach stop if there’s time.'],
    ['East Bali',/\b(?:east bali|tirta gangga|sidemen)\b/i,'For a slower East Bali day, you could pick one main stop, such as Tirta Gangga, and leave time for the drive.'],
    ['Kintamani',/\b(?:kintamani|mount batur|mt\.? batur)\b/i,'For Kintamani, you could plan around the Mount Batur views and a coffee stop.'],
  ];
  const tourDuration=q=>{
    const half=/\b(?:half[ -]day|1\/2 day)\b/i.test(q), full=/\b(?:full[ -]day|(?:up to )?10 hours)\b/i.test(q);
    return half&&!full?'Half day':full&&!half?'Full day (up to 10 hours)':'';
  };
  clips['tour-price-recorded']=Object.freeze({"text":"Standard private driver guide fares are five hundred thousand rupiah for a half day, or eight hundred thousand rupiah for a full day of up to ten hours. This includes the Suzuki van, driver, petrol, parking fees and cold mineral water. Budi will confirm your route, vehicle, availability and final total. Attraction tickets and other extras need confirmation.","src":"/assets/kawan-concierge/audio/kawan_price_20261223_001.wav","mouth":"0000000000001111110001101100111110111001111001111110111111010011111100100111110011111101110011110011110011101111011111111011101110011111111110000110111110000000001001101110011011010111111101111110110011110011011001100011001110111111111001110000011111111011101111111111000110111111110111011110011111011011100000001011011011110011011111100011001100111011100000","frameStep":0.06});
  clips['meeting-recorded']=Object.freeze({"text":"At Bali Airport, after collecting your luggage and clearing customs if arriving internationally, head to the public arrivals meeting area. Follow the meeting instructions Budi sends for your booking. If you cannot find your driver, stay in the arrivals area and WhatsApp Budi so he can direct you.","src":"/assets/kawan-concierge/audio/kawan_meeting_20261223_001.mp3","mouth":"000110111111110111011001110011100111000011111101100000000011100110011000000111110000000000000011000000000110000110111111111110000000011111100000000000111111101110110000011001110000000000000011011001110001110000011000010010100110111111110011000011111110010011100001101100101100100001000100000000000","frameStep":0.06});
  const standardTourGuide=clips['tour-price-recorded'].text;
  const unknownTourDetail=/^(?:(?:i |we )?(?:(?:don['’]t know|haven['’]t decided|haven['’]t booked)(?: (?:it|a hotel|yet)){0,2}|(?:am |are )?not sure(?: yet)?)|skip(?: it)?|unknown)[.!? ]*$/i;
  const tourRecap=/\b(?:review|recap|summari[sz]e|summary|what (?:have you got|have you noted)|read (?:it|that) back|ready to (?:send|request))\b/i;
  const changeTour=/\b(?:instead|change (?:the )?(?:tour|it) to|make it|switch to|replace (?:the )?(?:tour|it) with)\b/i;
  const kecakPlan=/^Uluwatu Temple and the Kecak fire dance(?: around sunset)?$/i;
  const tourNotes=(state)=> (state.notes||[]).filter(n=>state.tour==='Uluwatu'||!kecakPlan.test(n));
  function switchQuestion(state,extra=''){
    const proposed=state.pendingTour;
    return guideReply(state,(extra?extra+' ':'')+'Your draft is for '+state.tour+'. Switch it to '+proposed.target+' or keep '+state.tour+'? Nothing has been sent.','',
      {awaiting:'tour-switch',switchChoices:['Switch to '+proposed.target,'Keep '+state.tour]});
  }
  function tourReply(q,old){
    const fresh=old.mode!=='tour';
    const d=fresh?{mode:'tour',skipped:{}}:{...old,skipped:{...old.skipped}};
    const narr=[];
    const noFire=/\b(?:no|skip|without|leave out|not interested in) (?:the )?(?:kecak|fire (?:show|dance))\b/i.test(q);
    const sunsetFire=!noFire&&fireShow.test(q)&&(uluwatuOuting(q)||d.tour==='Uluwatu');
    const areas=tourAreas.filter(([,match])=>match.test(q));
    const pickup=q.match(/\b(?:pick(?:\s|-)?up (?:is |at |from )?|(?:we['’]re|we are|i['’]m|i am) staying (?:at|in) |our hotel is |staying (?:at|in) |based (?:at|in) )([^,;!?]+?)(?=\s+(?:on\s+\d|for\s+\d|with\s+\d|and\s+(?:we|there|then|there are))\b|[,;!?]|$)/i)?.[1];
    const clean=value=>String(value??'').replace(/[\r\n\t]+/g,' ').trim().replace(/[.!?]+$/,'').slice(0,130);
    const date=q.match(new RegExp(String.raw`\b(?:\d{1,2}\s+(?:`+months+String.raw`)|(?:`+months+String.raw`)\s+\d{1,2})(?:\s+\d{4})?\b`,'i'))?.[0]||q.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
    const bare=q.match(/^(?:(?:actually[, ]+)?(?:make that|make it|change (?:it|that) to)\s+|actually[, ]+)?(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)[.!? ]*$/i)?.[1];
    const count=partySize(q)||(bare&&(d.awaiting==='pax'||!/^(?:\d|one|two|three|four|five|six|seven|eight|nine|ten)/i.test(q))?(numbers.indexOf(bare.toLowerCase())+1||Number(bare)):0);
    const skipped=unknownTourDetail.test(q);
    const topic=q.match(/\b(?:tour|day trip)\s+(?:to|in|around|of)\s+([\p{L}][\p{L} -]{1,44})(?=\s+(?:for|on|from|with)\b|[,.!?]|$)/iu)?.[1];
    const samePlaceAsPickup=pickup&&areas.some(([,match])=>match.test(pickup));
    const explicit=changeTour.test(q);
    const candidate=areas.length===1&&!samePlaceAsPickup?areas[0][0]:'';
    // A bare destination may be an answer to the pickup question, not a tour change.
    const barePickup=d.awaiting==='place'&&candidate&&!uluwatuOuting(q)&&!fireShow.test(q)
      &&!dayTourIntent.test(q)&&/^(?:ubud|uluwatu|east bali|sidemen|kintamani)[.!?\s]*$/i.test(q);
    if(d.tour&&candidate&&candidate!==d.tour&&!barePickup&&!explicit){
      return switchQuestion({...d,pendingTour:{target:candidate,request:q}});
    }
    if(d.tour&&areas.length>1&&!pickup&&(explicit||sunsetFire||dayTourIntent.test(q))){
      return guideReply(d,'Those are different areas. Your '+d.tour+' draft is unchanged. Name one area if you want to switch, or ask Budi about separate outings.','',{contact:true,awaiting:d.awaiting});
    }
    const selectArea=!!candidate&&!barePickup&&(fresh||!d.tour||d.awaiting==='tour'||explicit);
    if(selectArea){d.tour=areas[0][0];if(!sunsetFire)narr.push(areas[0][2]);}
    else if(topic&&!areas.length&&(fresh||!d.tour||/\binstead\b/i.test(q))){d.tour=clean(topic);narr.push('I’ve noted '+d.tour+'. Budi can check the route.');}
    else if(areas.length>1&&!d.tour&&!pickup){narr.push('Those are different routes, so I’d pick one as the main destination.');}
    if(d.tour!==old.tour&&d.notes)d.notes=tourNotes(d);
    if(noFire&&d.notes){d.notes=d.notes.filter(n=>!kecakPlan.test(n));narr.push('I’ve left the fire dance out of your request.');}
    if(sunsetFire&&(!d.tour||d.tour==='Uluwatu')&&!samePlaceAsPickup){
      if(!d.tour)d.tour='Uluwatu';
      const plan='Uluwatu Temple and the Kecak fire dance'+(/\bsunset\b/i.test(q)?' around sunset':'');
      d.notes=[...new Set([...(d.notes||[]).filter(n=>!/^Uluwatu Temple and the Kecak fire dance/.test(n)),plan])].slice(-3);
      narr.push('I’ve noted '+plan+'.',clips['uluwatu-tickets'].text);
    }
    const duration=tourDuration(q);
    if(duration){d.duration=duration;if(!narr.length)narr.push('I’ve noted a '+duration.toLowerCase()+' tour.');}
    if(date)d.date=date;
    if(count>=1&&count<=50)d.pax=count;
    if(pickup&&clean(pickup)&&!/^\s*(?:where|what|please|time|from us)\b/i.test(pickup))d.place=clean(pickup);
    if(!d.place&&d.awaiting==='place'&&!skipped&&!date&&!count&&!tourRecap.test(q)&&!/[?]/.test(q)&&/^[\p{L}][\p{L}\p{N}'’ .&()-]{1,90}$/u.test(q)&&!/\b(?:how|can|do you|quote|available|price|yes|no|ok|thanks|book)\b/i.test(q))d.place=clean(q);
    if(/\b(?:kids?|children|child|infants?|adults?)\b/i.test(q)&&count>=1&&count<=50)d.groupNotes=clean([...q.matchAll(/\b(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:adults?|kids?|children|child|infants?)\b/gi)].map(m=>m[0]).join(', '));
    else if(count&&count!==old.pax)delete d.groupNotes;
    if(/\b(?:no (?:swings|waterfalls?|temples?|monkey forest)|easy walking|limited mobility|wheelchair|child seat|relaxed pace|not too rushed|not too much walking)\b/i.test(q)){
      const preference=clean(q);d.notes=[...new Set([...(d.notes||[]),preference])].slice(-3);
      if(!narr.length)narr.push('I’ve added that preference for Budi.');
    }
    if(skipped&&old.awaiting)d.skipped[old.awaiting]=true;
    for(const key of ['tour','place','date','pax'])if(d[key])delete d.skipped[key];
    const missing=[['tour','Which area interests you: Ubud, Uluwatu, East Bali or Kintamani?'],['date',clips['tour-date'].text],['pax',clips['tour-guests'].text],['place',clips['tour-pickup'].text]];
    const next=missing.find(([key])=>!d[key]&&!d.skipped[key]);
    d.awaiting=next?.[0]||'';
    const review=tourRecap.test(q)||!next;
    if(!narr.length&&/\b(?:what (?:can|could|should) (?:we|i) (?:see|do|visit)|what(?:’s|'s| is) there|what stops|things to do)\b/i.test(q)){const idea=tourAreas.find(([area])=>area===d.tour);if(idea)narr.push(idea[2]);}
    const askingPrice=priceIntent.test(q);
    if(askingPrice){
      if((duration||/\b(?:private driver|private tour|day tours?|day trips?|standard|half[ -]day|full[ -]day)\b/i.test(q))&&!/\b(?:available|availability|per person|tickets?|extra|discount|special|child seat|wheelchair)\b/i.test(q)){
        const recap=[d.tour,d.duration,d.date,d.pax&&d.pax+' people',d.place&&'pick-up: '+d.place].filter(Boolean).join(' · ');
        return guideReply(d,standardTourGuide,'tour-price-recorded',{contact:true,awaiting:d.awaiting,review,recap,nextQuestion:next?.[1]||'',detailNote:narr.join(' ')});
      }
      else narr.push(clips.fare.text);
    }
    else if(/\b(?:available|availability|book (?:it|this))\b/i.test(q))narr.push('Budi will need to confirm availability and the total price.');
    if(!narr.length)narr.push(skipped?'No problem. I’ll leave that open for now.':fresh?'I can help plan a private Bali day tour.':date||count||pickup||d.place!==old.place?'Got it.':'I’ll keep this as a tour enquiry for Budi to confirm.');
    const details=[d.tour,d.duration,d.date,d.pax&&d.pax+' people',d.place&&'pick-up: '+d.place].filter(Boolean).join(' · ');
    if(fresh&&!d.tour&&!date&&!count&&!pickup&&!duration&&!askingPrice&&!review&&areas.length===0&&d.awaiting==='tour'){
      return guideReply(d,clips['tour-choose-recorded'].text,'tour-choose-recorded',{contact:true,awaiting:'tour'});
    }
    // Give the entire recorded closing line its own reply. A separate visible recap shows exact visitor details.
    if(review&&!next&&!askingPrice&&!sunsetFire&&!noFire&&!selectArea&&!topic
        &&! /\b(?:available|availability|book (?:it|this)|no swings|easy walking|limited mobility|wheelchair|child seat|relaxed pace|not too rushed|not too much walking)\b/i.test(q)
        &&(tourRecap.test(q)||date||count||pickup||d.place!==old.place)){
      return guideReply(d,clips['tour-review-recorded'].text,'tour-review-recorded',{contact:true,review:true,recap:details});
    }
    if(review&&details)narr.push(details+'.');
    if(next)narr.push(next[1]);
    if(review)narr.push('Review the WhatsApp draft below. Nothing has been sent or booked.');
    const firstDateOnly=fresh&&!date&&!count&&!pickup&&!review&&!askingPrice&&d.awaiting==='date';
    if(firstDateOnly&&sunsetFire&&d.tour==='Uluwatu'&&narr.length===3
        &&narr[1]===clips['uluwatu-tickets'].text&&narr[2]===clips['tour-date'].text){
      return guideReply(d,narr[0]+' '+clips['uluwatu-sunset'].text,'',{contact:true,awaiting:d.awaiting,promptClip:'uluwatu-sunset'});
    }
    const plainPlace=q.toLowerCase().trim().replace(/[.!?]+$/,'').match(/^(?:(?:can (?:we|i) do (?:an? )?|(?:we|i) (?:want|would like) (?:an? )?)?(?:an? )?(?:day tour|day trip|tour) (?:to|in|around) )?(uluwatu|kintamani|sidemen|east bali)(?: (?:day tour|day trip|tour))?$/)?.[1];
    const fullTourKey=({'uluwatu':'uluwatu-tour','kintamani':'kintamani-tour','sidemen':'sidemen-tour','east bali':'east-bali-tour'})[plainPlace];
    if(firstDateOnly&&selectArea&&fullTourKey&&!d.notes?.length&&narr.length===2&&narr[0]===areas[0][2]&&narr[1]===clips['tour-date'].text){
      return guideReply(d,clips[fullTourKey].text,'',{contact:true,awaiting:d.awaiting,promptClip:fullTourKey});
    }
    const promptClip=askingPrice?'fare':sunsetFire?'uluwatu-tickets':({date:'tour-date',pax:'tour-guests',place:'tour-pickup'}[d.awaiting]||'');
    // Use the complete recording only for an uncomplicated first Ubud answer.
    // If the visitor supplies other details, keep their reply and date flow unchanged.
    const plainUbud=selectArea&&d.tour==='Ubud'&&!review&&!askingPrice&&!count&&!pickup&&!d.notes?.length&&d.awaiting==='date'
      &&narr.length===2&&narr[0]===areas[0][2]&&narr[1]===clips['tour-date'].text;
    if(plainUbud)return guideReply(d,clips['ubud-full-recorded'].text,'',{contact:true,awaiting:d.awaiting,promptClip:'ubud-full-recorded'});
    return guideReply(d,narr.join(' '),'',{contact:true,awaiting:d.awaiting,review,promptClip});
  }
  // Reuse existing approved recordings and amplitude-derived mouth cues.
  Object.assign(clips,{"planner-party":{"text":"How many adults and children will be travelling? Please include the children's ages if relevant.","src":"/assets/kawan-concierge/audio/kawan_0478.mp3","mouth":"001101101000000000110110000000100000000000110000000000001110000001100000100100010001000000000111000000","frameStep":0.06},"planner-pace":{"text":"A relaxed outing means fewer stops and more time at each place. A busier sightseeing day covers more ground. Which pace would your group enjoy?","src":"/assets/kawan-concierge/audio/kawan_addon_20261115_014.wav","mouth":"000000011100011001000000000010001100000001100110000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000","frameStep":0.06},"planner-interest":{"text":"Of course. Would you prefer a relaxed beach day, culture and temples, scenic countryside, or something adventurous?","src":"/assets/kawan-concierge/audio/kawan_0009.mp3","mouth":"000001100011100000000000000000000001101101101111111111000010000111111000011001100000011001100010001100000110000000110010000000000000000000000000000000","frameStep":0.06},"planner-base":{"text":"What is your exact pickup location? A hotel or villa name helps avoid confusion.","src":"/assets/kawan-concierge/audio/kawan_0479.mp3","mouth":"0000000001101001111101100100011110110111111100001011011111100111011110010001000100111000000000011000","frameStep":0.06},"guide-Ubud":{"text":"For a ubud day tour, please tell Budi about culture, temples or countryside stops. He can check the available options and give you a current quote.","src":"/assets/kawan-concierge/audio/kawan_0096.mp3","mouth":"00000011100101101100111110000000001100111100100110111000110001110011000100001110010000100011100000000001011001100011011101001000000000000111001100001100","frameStep":0.06},"guide-Uluwatu":{"text":"For a uluwatu day tour, please tell Budi about coastal viewpoints, beaches or temple stops. He can check the available options and give you a current quote.","src":"/assets/kawan-concierge/audio/kawan_0099.mp3","mouth":"000000000111001111100011111000011001111110000000000001110000111111000100110101111100000100110010011000000000011001110001100100110011100000000000000010111001001111111101001000000000000000000001100000111000011100000000000","frameStep":0.06},"guide-East Bali":{"text":"For a east bali day tour, please tell Budi about your preferred sights and a comfortable travel pace. He can check the available options and give you a current quote.","src":"/assets/kawan-concierge/audio/kawan_0105.mp3","mouth":"00000000001111110000000111111011100111110000000011000111100110111110111100111101101100111100001100110011010111100110110111000000000000010011011101111110110011100000111100110011111101110000111000000000","frameStep":0.06},"guide-Kintamani":{"text":"For a kintamani day tour, please tell Budi about scenic views and the stops you would most like to include. He can check the available options and give you a current quote.","src":"/assets/kawan-concierge/audio/kawan_0102.mp3","mouth":"00001101100010111110001110011100000001100011101101110110000000000011100000000000010010011000011001100110000000010000001100010001101111000110010000000000000000001110000100011010011000001100","frameStep":0.06},"guide-lunch":{"text":"Let Budi know your food preferences and budget. Please confirm whether lunch is included or paid separately in your quote.","src":"/assets/kawan-concierge/audio/kawan_0064.mp3","mouth":"00000000110001011111110001000110000010000001100100000000000000100011000110011011010000000000000000000010000000000000000000000000000000000000","frameStep":0.06},"guide-walking":{"text":"We can discuss fewer stops, a gentler pace and easier access. Tell Budi about any walking or step concerns so he can check the route carefully.","src":"/assets/kawan-concierge/audio/kawan_addon_20261115_028.wav","mouth":"000000000011001110100001110000111000110000000000101100100111000100100011100110000000000011110000001111110111010000011000000100110010011000110100000010001111000000011000100","frameStep":0.06},"guide-preferences":{"text":"I've noted your preferences and will keep them in mind when suggesting tours.","src":"/assets/kawan-concierge/audio/kawan_booking_20261118_039.wav","mouth":"00000000000000000000001001100110001100100011100000000010100000010011000000111100000000000110010100000001110000000000000000","frameStep":0.06},"guide-relaxed":{"text":"Let's choose fewer stops, leave time for lunch and avoid rushing. Tell Budi about any walking or heat concerns when planning the day.","src":"/assets/kawan-concierge/audio/kawan_0057.mp3","mouth":"00000000010001110001111001110000011001110011111000010011011101110011000000111001101111111100011111101100110000001100110000011001111001011100","frameStep":0.06},"guide-confirm":{"text":"Please get the final price directly from Budi before confirming. I cannot verify a live quote here.","src":"/assets/kawan-concierge/audio/kawan_0078.mp3","mouth":"00000000000111100000000100001100110000110000000000000000000000000000000000000000000100010001110000110000100000000000000000000000000100000000000000000000000000000","frameStep":0.06}});
  // Conversational tour discovery: local, deterministic and based on TBT's existing tours.
  // Discovery never sends data, creates a booking, or invents an exact route price.
  const plannerRoutes=Object.freeze({
    'Ubud':{match:/\b(?:ubud|tegallalang|monkey forest)\b/i,focus:'rice terraces, village culture and temple or forest stops',easy:'pick one countryside stop and a comfortable lunch; leave steps or long walks optional'},
    'Uluwatu':{match:/\b(?:uluwatu|melasti|kecak)\b/i,focus:'coastal viewpoints, beaches and sunset at Uluwatu Temple',easy:'choose one viewpoint or beach rather than trying to fit many stops; verify access at each venue'},
    'East Bali':{match:/\b(?:east bali|sidemen|tirta gangga)\b/i,focus:'countryside, water gardens and a quieter scenic drive',easy:'make Sidemen or Tirta Gangga your main stop, with extra breaks and driving time'},
    'Kintamani':{match:/\b(?:kintamani|mount batur|mt\.? batur)\b/i,focus:'volcano views, scenic highlands and a coffee stop',easy:'choose a viewpoint and lunch rather than a strenuous trek'}
  });
  const plannerStart=/\b(?:help (?:(?:me|us) )?(?:choose|decide|plan)|recommend|suggest(?:ion|ions)?|which (?:tour|trip|area|day trip)|what (?:tour|trip|should we do|should i do)|best (?:tour|trip|day trip)|ideas for (?:a|our) (?:day|tour)|not sure (?:what|which)|first time in bali|what do you recommend|what would you recommend)\b/i;
  const plannerCompare=/\b(?:compare|versus|vs\.?|difference|which (?:one|is better|would you choose|would suit)|better (?:for|with)|alternatives?|other options?|something (?:else|different))\b/i;
  // A generic tour request with group/pickup details is discovery, not an airport enquiry.
  function genericTourDiscovery(q){
    if(!/\b(?:tours?|day trips?|sightseeing)\b/i.test(q))return false;
    if(/\b(?:airport|dps|ngurah rai|transfer|shuttle|ferry|fast boat)\b/i.test(q))return false;
    // Do not intercept a named tour or a route to/in/around a destination.
    const withoutPickup=q.replace(/\b(?:staying (?:in|at)|based (?:in|at)|pickup (?:from|at)|pick-up (?:from|at)|our hotel is|from)\s+[^,;!?]+?(?=\s+(?:and (?:we|want|would)|with\s+\d|on\s+\d|for\s+\d)|[,;!?]|$)/ig,'');
    if(Object.values(plannerRoutes).some(x=>x.match.test(withoutPickup)))return false;
    if(/\b(?:tour|day trip)\s+(?:to|in|around|of)\s+\p{L}/iu.test(withoutPickup))return false;
    if(/\b(?:quote|book|price|cost|fare|how much)\b/i.test(q)&&!partySize(q)&&!/\b(?:staying|based|pick.?up|from)\b/i.test(q))return false;
    return /\b(?:a tour|some tours?|day tours?|day trips?|sightseeing|tour for|tour options|tours for|tours from|private tour|tour please)\b/i.test(q)||/^(?:tour|tours)[.!? ]*$/i.test(q);
  }
  function plannerReply(q,old){
    const prior=old.plan||{},plan={...prior,interests:[...(prior.interests||[])],excluded:[...(prior.excluded||[])]};
    const state={...old,mode:'tour',planning:true,plan,skipped:{...(old.skipped||{})}};
    const chosen=Object.keys(plannerRoutes).filter(k=>plannerRoutes[k].match.test(q));
    const set=(field,value)=>{if(value)state[field]=value};
    const parsedParty=partySize(q),barePax=plan.awaiting==='party'&&/^(?:[1-9]|[1-4][0-9]|50|one|two|three|four|five|six|seven|eight|nine|ten)[.!? ]*$/i.test(q)?q.replace(/[.!? ]/g,''):null;
    let pax=parsedParty||(barePax?(numbers.includes(barePax.toLowerCase())?numbers.indexOf(barePax.toLowerCase())+1:Number(barePax)):null);
    if(pax>=1&&pax<=50){state.pax=pax;const groups=[...q.matchAll(/\b(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:adults?|kids?|children|child|infants?)\b/gi)].map(m=>m[0]).join(', ');if(groups)state.groupNotes=groups;else if(pax!==old.pax)delete state.groupNotes;}
    if(/\b(?:kids?|children|child|toddlers?|family)\b/i.test(q)&&! /\b(?:no|without) (?:kids|children)\b/i.test(q))plan.party='family with children';
    if(/\b(?:older|elderly|senior|parents|grandparents|limited mobility|wheelchair|mobility|not much walking|easy walking|no stairs|less walking)\b/i.test(q))plan.party='travellers who prefer easier walking';
    if(/\b(?:couple|honeymoon|just (?:the )?two of us)\b/i.test(q))plan.party='couple';
    if(/\b(?:no|without) (?:kids|children)\b/i.test(q))plan.party='adults';
    if(/\b(?:relaxed|slow|easy|not (?:too )?rushed|less walking|no stairs|shorter|take our time|not too much walking)\b/i.test(q))plan.pace='relaxed';
    else if(/\b(?:busy|packed|active|adventure|lots of activities|more stops)\b/i.test(q))plan.pace='active';
    else if(/\b(?:balanced|moderate|normal pace)\b/i.test(q))plan.pace='balanced';
    const topics=[['culture',/\b(?:culture|temples?|rice terraces?|traditional|villages?)\b/i],['coast',/\b(?:sunset|beaches?|coast|ocean|kecak)\b/i],['scenery',/\b(?:mountains?|volcano|views?|scenic|countryside|nature)\b/i],['quiet',/\b(?:quiet|less crowded|no crowds|peaceful|hidden gems)\b/i]];
    for(const [name,re] of topics)if(re.test(q)){if(new RegExp('\\b(?:no|skip|without|avoid|not interested in)\\s+(?:the\\s+)?'+(name==='coast'?'(?:beach|sunset|coast)':name==='culture'?'(?:temple|culture)':name==='scenery'?'(?:mountains?|volcano|views?)':'(?:quiet|crowds?)'),'i').test(q)){plan.excluded=[...new Set([...plan.excluded,name])];plan.interests=plan.interests.filter(x=>x!==name)}else{plan.interests=[...new Set([...plan.interests,name])];plan.excluded=plan.excluded.filter(x=>x!==name)}}
    const pickup=q.match(/\b(?:staying (?:in|at)|based (?:in|at)|pickup (?:from|at)|pick-up (?:from|at)|our hotel is|from)\s+([^,;!?]+?)(?=\s+(?:and (?:we|want|would)|with\s+\d|on\s+\d)|[,;!?]|$)/i)?.[1];
    const knownBase=/^(?:sanur|kuta|legian|ubud|canggu|seminyak|nusa dua|jimbaran|uluwatu|sidemen|amed|lovina|kintamani)[.!? ]*$/i;
    const pureBase=plan.awaiting==='base'&&knownBase.test(q)&&!/\b(?:tour|choose|prefer|instead)\b/i.test(q);
    if(pickup)state.place=placeText(pickup);
    else if(pureBase)state.place=placeText(q);
    if(!pickup&&!pureBase&&plan.awaiting==='base'&&!chosen.length&&!unknownTourDetail.test(q)&&/^[\p{L}][\p{L}\p{N}'’ .&()-]{1,90}$/u.test(q)&&!/\b(?:how|what|why|which|can|recommend|suggest|tour|not|skip|yes|no|thanks|other)\b/i.test(q))state.place=placeText(q);
    if(state.place)plan.base=state.place;
    if(unknownTourDetail.test(q)&&plan.awaiting)plan['skip_'+plan.awaiting]=true;
    const duration=tourDuration(q);if(duration)set('duration',duration);
    const date=q.match(new RegExp(String.raw`\b(?:\d{1,2}\s+(?:`+months+String.raw`)|(?:`+months+String.raw`)\s+\d{1,2})(?:\s+\d{4})?\b`,'i'))?.[0]||q.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];if(date)set('date',date);
    const risky=/\b(?:refund|cancel|deposit|payment|already booked|my booking|our booking|medical emergency|available|availability|guarantee|price|cost|fare|how much|tickets?)\b/i;
    if(risky.test(q)){const pricing=/\b(?:price|cost|fare|how much)\b/i.test(q),answer=pricing?standardTourGuide:'Budi needs to confirm availability, ticket arrangements, booking changes and any extra charges. Nothing is booked here.';return guideReply(state,answer,pricing?'tour-price-recorded':'',{contact:false,awaiting:'planner-'+(plan.awaiting||'choice')});}
    const selection=!pickup&&!pureBase&&!plannerCompare.test(q)&&chosen.length===1&&(/\b(?:choose|book|pick|go with|sounds good|let'?s do|we want|prefer|instead|quote for)\b/i.test(q)||plan.awaiting==='choice'&&/^(?:ubud|uluwatu|east bali|sidemen|kintamani|mount batur)[.!? ]*$/i.test(q));
    const acceptance=/^(?:yes|that one|first one|option 1|sounds good|go with that|let'?s do it)[.!? ]*$/i.test(q);
    const alt=/^(?:second one|option 2)[.!? ]*$/i.test(q);
    const target=selection?chosen[0]:plan.awaiting==='choice'&&acceptance&&plan.recommended?plan.recommended:plan.awaiting==='choice'&&alt&&plan.alternative?plan.alternative:'';
    if(target){
      const {planning,plan:preferences,...next}=state;
      next.tour=target;next.awaiting='';next.notes=[...new Set([...(next.notes||[]),preferences.party&&'Group: '+preferences.party,preferences.pace&&'Pace: '+preferences.pace,preferences.interests.length&&'Interests: '+preferences.interests.join(', '),preferences.excluded.length&&'Please avoid: '+preferences.excluded.join(', ')].filter(Boolean))].slice(-6);
      const reply=tourReply(target+' day tour',next);
      return {...reply,answer:'Good choice. '+target+' is your preferred route. '+reply.answer,clip:'',promptClip:reply.clip&&clips[reply.clip]?.text&&reply.answer.includes(clips[reply.clip].text)?reply.clip:reply.promptClip||''};
    }
    const rank=Object.keys(plannerRoutes).map(area=>{
      let score=0;
      const interests=plan.interests;
      if(area==='Ubud'){score+=interests.includes('culture')?4:0;score+=/ubud/i.test(plan.base||'')?3:0}
      if(area==='Uluwatu'){score+=interests.includes('coast')?5:0;score+=/nusa dua|jimbaran|uluwatu|kuta/i.test(plan.base||'')?2:0}
      if(area==='East Bali'){score+=interests.includes('quiet')?5:0;score+=interests.includes('scenery')?2:0;score+=/sidemen|amed/i.test(plan.base||'')?3:0}
      if(area==='Kintamani'){score+=interests.includes('scenery')?4:0;score+=/kintamani/i.test(plan.base||'')?3:0}
      if(plan.pace==='relaxed'&&area==='Ubud')score++;
      if(plan.pace==='relaxed'&&plan.base&&/sidemen/i.test(plan.base)&&area==='East Bali')score+=2;
      if(chosen.includes(area)&&!pureBase)score+=4;
      if(plan.excluded.includes('culture')&&area==='Ubud')score-=4;if(plan.excluded.includes('coast')&&area==='Uluwatu')score-=4;if(plan.excluded.includes('scenery')&&['Kintamani','East Bali'].includes(area))score-=3;
      return {area,score}
    }).sort((a,b)=>b.score-a.score).map(x=>x.area);
    if(plannerCompare.test(q)&&chosen.length===2){
      plan.recommended=chosen[0];plan.alternative=chosen[1];delete plan.discussed;plan.awaiting='choice';
      return guideReply(state,chosen.map(area=>area+': '+plannerRoutes[area].focus+'.').join(' ')+' '+(plan.pace==='relaxed'||plan.party?.includes('walking')?'With your preferred pace, compare access and drive time with Budi. ':'')+' Which would you prefer? Or ask me about another option.','',{contact:false,awaiting:'planner-choice',switchChoices:['Choose '+chosen[0],'Choose '+chosen[1]]});
    }
    const needsParty=!state.pax&&!plan.party&&!plan.skip_party,needsPace=!plan.pace&&!plan.skip_pace,needsInterest=!plan.interests.length&&!plan.skip_interest,needsBase=!plan.base&&!plan.skip_base;
    let prompt='';
    if(needsParty){plan.awaiting='party';prompt='Who is travelling? For example, two adults, a family with children, or travellers who prefer easy walking.'}
    else if(needsPace){plan.awaiting='pace';prompt='Would you prefer a relaxed day, a balanced day or an active day with more stops?'}
    else if(needsInterest){plan.awaiting='interest';prompt='What sounds best: culture and rice terraces, beaches and sunset, volcano views, or quieter countryside?'}
    else if(needsBase){plan.awaiting='base';prompt='Where are you staying in Bali? Your pickup area helps me suggest a practical route.'}
    if(prompt&&!plannerCompare.test(q)){const choices={party:['Two adults','Family with children','Prefer easy walking'],pace:['Relaxed','Balanced','Active'],interest:['Culture and rice terraces','Beaches and sunset','Volcano views','Quiet countryside']}[plan.awaiting]||[];const key='planner-'+plan.awaiting;return guideReply(state,clips[key].text,key,{contact:false,awaiting:key,switchChoices:choices});}
    let [first,second]=rank;
    if(/\b(?:other|another|different|alternative)\b/i.test(q)&&prior.recommended){first=rank.find(x=>x!==prior.recommended)||first;second=rank.find(x=>x!==first&&x!==prior.recommended)||second}
    plan.recommended=first;plan.alternative=second;delete plan.discussed;plan.awaiting='choice';
    const easy=plan.pace==='relaxed'||/walking|family/.test(plan.party||'');
    const context=[plan.party==='family with children'?'a family with children':plan.party==='couple'?'a couple':plan.party||state.pax&&state.pax+' travellers',plan.pace&&plan.pace+' pace',plan.base&&'starting in '+plan.base].filter(Boolean).join(', ');
    const answer=(context?'For '+context+', I’d suggest ':'I’d suggest ')+first+' for '+plannerRoutes[first].focus+'. '+(easy?'To keep it comfortable, '+plannerRoutes[first].easy+'. ':'')+second+' is another option for '+plannerRoutes[second].focus+'. Travel and site access vary; Budi can confirm a route suited to your group. Would you like '+first+', '+second+', or another idea?';
    return guideReply(state,answer,'',{contact:false,awaiting:'planner-choice',switchChoices:['Choose '+first,'Choose '+second,'Other options']});
  }
  // Follow-up answers retain the visitor's actual selection, not just the last area mentioned.
  const followupFacts=Object.freeze({
    Ubud:{see:'rice terraces, a village culture or temple stop, and optionally the Monkey Forest',walk:'rice terraces and forest or temple stops can involve uneven paths or steps; we can leave those optional'},
    Uluwatu:{see:'a coastal viewpoint, a beach and Uluwatu Temple around sunset; the Kecak fire dance is optional',walk:'beach access and temple grounds can involve slopes or steps; choose viewpoints and check access with Budi'},
    'East Bali':{see:'Sidemen countryside, Tirta Gangga water gardens or local village stops',walk:'water gardens and village stops vary in terrain; choose easier paths and shorter visits where possible'},
    Kintamani:{see:'Mount Batur views, highland scenery and a coffee stop; a trek is not necessary',walk:'a scenic viewpoint and café can make this a less strenuous outing; Budi can confirm access'}
  });
  const excludedStops=Object.freeze([
    ['Monkey Forest',/\bmonkey forest\b/i],['waterfalls',/\bwaterfalls?\b/i],['temples',/\btemples?\b/i],['beaches',/\bbeaches?\b/i],['Kecak fire dance',/\b(?:kecak|fire dance|fire show)\b/i],['swings',/\bswings?\b/i]
  ]);
  function tourFollowup(q,old){
    if(!old.planning&&old.mode!=='tour')return null;
    if(/\b(?:airport|dps|ngurah rai|transfer|refund|cancel|deposit|payment|already booked|my booking|our booking|medical emergency|in danger|serious injury|ambulance|multi[ -]day|nusa penida|nusa lembongan|hotel[ -]to[ -]hotel|ferry)\b/i.test(q))return null;
    const advisory=!!old.planning,plan=old.plan?{...old.plan,interests:[...(old.plan.interests||[])],excluded:[...(old.plan.excluded||[])]}:null;
    const state={...old,notes:[...(old.notes||[])],...(plan?{plan}:{})};
    const named=Object.keys(followupFacts).find(area=>plannerRoutes[area].match.test(q));
    const reference=named||old.tour||plan?.discussed||plan?.recommended;
    const facts=followupFacts[reference];
    const isChoice=/^(?:can|could|may) (?:we|i) (?:choose|pick|go with|do|book) (?:this|that|it|this one|that one|the first one|the second one)(?:\s+(?:tour|option|day trip))?[.!? ]*$/i.test(q);
    if(isChoice&&advisory&&plan?.recommended){const chosen=/second/i.test(q)?plan.alternative:/first/i.test(q)?plan.recommended:plan.discussed||plan.recommended;return plannerReply('Choose '+chosen,state);}
    if(isChoice&&old.tour&&!advisory)return tourReply('Review',state);
    if(/\b(?:actually|instead|change|make it|prefer)\b/i.test(q)&&/\b(?:relaxed|balanced|active|less walking|not too rushed)\b/i.test(q)&&!advisory){const pace=/\b(?:relaxed|less walking|not too rushed)\b/i.test(q)?'relaxed':/\bactive\b/i.test(q)?'active':'balanced';state.notes=state.notes.filter(n=>!/^Pace: /.test(n)).concat('Pace: '+pace);return guideReply(state,'I’ve updated your preferred pace to '+pace+'. '+(old.tour?old.tour+' remains your selected tour. ':'')+' Budi can confirm the stops and timing.','',{contact:true,awaiting:state.awaiting});}
    const negative=/\b(?:skip|leave out|avoid|without|no|not interested in|don['’]t want|do not want|remove)\b/i;
    const positive=/\b(?:include|add|put back|actually want|changed our mind)\b/i;
    const avoided=excludedStops.filter(([,re])=>re.test(q));
    if(avoided.length&&(negative.test(q)||positive.test(q))){
      const remove=negative.test(q);
      const labels=avoided.map(x=>x[0]),notes=(state.notes||[]).filter(n=>!labels.some(label=>n.toLowerCase()===(('Please avoid: '+label).toLowerCase())));
      if(remove)notes.push(...labels.map(label=>'Please avoid: '+label));
      if(remove&&labels.includes('Kecak fire dance'))state.notes=notes.filter(n=>!kecakPlan.test(n));else state.notes=notes;
      if(plan){plan.stopExclusions=[...new Set([...(plan.stopExclusions||[]).filter(x=>!labels.includes(x)),...(remove?labels:[])])];}
      const reply=remove?'Absolutely. I’ve left '+labels.join(' and ')+' out of your suggested plan. We can make the day more flexible around your other interests.':'I’ve noted that '+labels.join(' and ')+' can be considered again; Budi can confirm the practical arrangements.';
      return guideReply(state,reply+(reference?' '+reference+' is still your '+(advisory?'suggested':'selected')+' route.':''),'',{contact:!advisory,awaiting:advisory?'planner-choice':state.awaiting,switchChoices:advisory&&plan?.recommended?['Choose '+plan.recommended,'Other options']:[]});
    }
    const price=/\b(?:how much|price|cost|fare|what (?:does|is) (?:that|it|the price) include|what(?:’s|'s| is) included|inclusions)\b/i;
    if(price.test(q)&&!/\b(?:walking|walk|time|long|hours|drive|distance|stairs|steps)\b/i.test(q)){
      const specific=/\b(?:extra|tickets?|lunch|child seat|wheelchair|discount|per person|special)\b/i.test(q);
      const answer=specific?'Budi can confirm that extra cost or inclusion for your group. The published standard guide rates are not a final trip price.':standardTourGuide;
      return guideReply(state,answer,specific?'':'tour-price-recorded',{contact:!advisory,awaiting:advisory?'planner-'+(plan?.awaiting||'choice'):state.awaiting});
    }
    let reply='';
    if(/\b(?:what (?:will|would|can|could|should) (?:we|i) (?:see|visit|do)|what(?:’s|'s| is) there|what (?:stops|places)|what does (?:the|this|that) tour include|what happens on)\b/i.test(q)&&facts){
      const avoids=[...(state.notes||[]).filter(n=>/^Please avoid: /.test(n)).map(n=>n.slice(14)),...(plan?.stopExclusions||[])];
      let see=facts.see;if(avoids.some(x=>/monkey forest/i.test(x)))see=see.replace(', and optionally the Monkey Forest','');
      if(avoids.some(x=>/kecak/i.test(x)))see=see.replace('; the Kecak fire dance is optional','');
      if(avoids.some(x=>/temples?/i.test(x)))see=see.replace(/ or temple stop| and Uluwatu Temple around sunset/gi,'');
      if(avoids.some(x=>/beaches/i.test(x)))see=see.replace(/, a beach and /gi,', and ');
      reply='For '+reference+', you could build the day around '+see+'. '+(avoids.length?'I’ve left your excluded stops out. ':'')+'These are suggestions, not a fixed itinerary.';
    }
    else if(/\b(?:walking|walk|stairs|steps|mobility|accessible|wheelchair)\b/i.test(q)&&facts){
      if(/\b(?:prefer|need|want|can['’]t|cannot|no|not much|less|limited|avoid|easy)\b/i.test(q)){
        state.notes=[...new Set([...state.notes,'Prefer shorter walks and easier access'])];
        if(plan){plan.pace='relaxed';plan.party='travellers who prefer easier walking';}else state.notes=state.notes.filter(n=>!/^Pace: /.test(n)).concat('Pace: relaxed');
      }
      reply='For '+reference+', '+facts.walk+'. I can suggest a gentler plan, but exact walking distance and accessibility need confirmation for the actual stops.';
    }
    else if(/\b(?:how long|duration|how many hours|drive time|travel time|how far)\b/i.test(q)&&facts){
      reply='That depends on your pickup area'+(state.place?' ('+state.place+')':'')+', traffic and the stops you choose. The published full-day private driver guide is up to 10 hours; a half-day can suit a smaller route. Budi can confirm realistic timing for '+reference+'.';
    }
    else if(/\b(?:lunch|food stop|meal|break|restaurant)\b/i.test(q)){
      state.notes=[...new Set([...state.notes,'Allow time for lunch and breaks'])];
      reply='Yes, we can ask Budi to allow time for lunch or breaks'+(reference?' on the '+reference+' plan':'')+'. The restaurant, dietary preferences and meal cost can be agreed separately.';
    }
    else if(named&&/^(?:and |but )?(?:what about|how about|could we do|would you suggest)\b/i.test(q)){
      const current=old.tour||plan?.recommended;
      reply=named+' is another option for '+followupFacts[named].see+'. '+(current&&current!==named?'Compared with '+current+', it is a different route. Your '+current+' plan stays unchanged unless you choose to switch.':'You can choose this route or ask about another area.');
      if(advisory&&plan){plan.alternative=named;plan.discussed=named;return guideReply(state,reply,'',{contact:false,awaiting:'planner-choice',switchChoices:[...(current&&current!==named?['Choose '+current]:[]),'Choose '+named]});}
      if(!advisory&&current&&current!==named){return guideReply({...state,pendingTour:{target:named,request:named+' day tour'}},reply+' Would you like to switch or keep your existing tour?','',{contact:false,awaiting:'tour-switch',switchChoices:['Switch to '+named,'Keep '+current]});}
    }
    if(!reply)return null;
    return guideReply(state,reply,'',{contact:!advisory,awaiting:advisory?'planner-'+(plan?.awaiting||'choice'):state.awaiting,switchChoices:advisory&&plan?.recommended?['Choose '+plan.recommended,...(plan.alternative?['Choose '+plan.alternative]:[]),'Other options']:[]});
  }
  function makeReply(text,old,rates){
    const q=String(text).trim().slice(0,300),d={...old};
    if(/\b(?:medical emergency|in danger|serious injury|ambulance)\b/i.test(q))return {state:d,answer:'If someone is in immediate danger, ask nearby staff for emergency help now. Don’t wait for a reply here or on WhatsApp.'};
    const social=/^(?:hi|hey|hello|hiya|good\s+(?:morning|afternoon|evening)|g['’]?day|halo|hallo|selamat\s+(?:pagi|siang|sore|malam))(?:[\s,]+(?:there|budi|kawan|mate))?[\s.!?]*$/i;
    const identity=/^(?:who are you|are you (?:budi|kawan|a real person|human)|is (?:that|this) budi)[\s.!?]*$/i;
    const contactBudi=/^(?:(?:can|could|may) (?:i|we) |i(?:['’]d like| want) to |(?:please|help me) )?(?:talk to|speak (?:to|with)|message|contact|whatsapp)(?:\s+with)?\s+budi(?:\s+please)?[\s.!?]*$/i;
    const contextual=old.pendingTour?null:tourFollowup(q,old);
    if(contextual)return contextual;
    if(!old.pendingTour&&(old.planning||plannerStart.test(q)||genericTourDiscovery(q)||plannerCompare.test(q)&&/\b(?:ubud|uluwatu|sidemen|east bali|kintamani)\b/i.test(q))&&!/\b(?:airport|dps|ngurah rai|refund|cancel|deposit|payment|my booking|our booking|already booked|multi[ -]day|several days|island trip|nusa penida|nusa lembongan|hotel[ -]to[ -]hotel|hotel transfer|port transfer|fast boat|ferry)\b/i.test(q)&&!contactBudi.test(q)&&!social.test(q)&&!identity.test(q))return plannerReply(q,old);
    if(old.mode==='tour'&&old.pendingTour){
      const { pendingTour:pending,...unchanged }=old;
      const command=q.toLowerCase().replace(/[.!?]+$/,'').trim();
      const target=pending.target.toLowerCase(),current=old.tour.toLowerCase();
      if(command==='switch to '+target||command===target||/^(?:yes,? )?switch(?: the tour)?$/.test(command)){
        return tourReply(pending.request+' instead',unchanged);
      }
      if(command==='keep '+current||command==='keep '+current+' tour'||/^(?:no|keep (?:it|the current tour)|don['’]t switch)$/.test(command)){
        const kept=tourReply('Keep the current tour?',unchanged);
        return {...kept,answer:'Keeping '+old.tour+'. '+kept.answer};
      }
      if(changeTour.test(q)){
        const stayingWithProposal=tourAreas.find(([area])=>area===pending.target)?.[1].test(q);
        const preserveFire=stayingWithProposal&&fireShow.test(pending.request)&&!fireShow.test(q);
        return tourReply(preserveFire?q+' '+pending.request:q,unchanged);
      }
      if(/\b(?:both|separate (?:days|outings)|different day)\b/i.test(q))return switchQuestion(old,'This draft is for one day tour. Budi can help plan separate outings.');
      if(/\b(?:airport transfer|airport pickup|airport drop-off|transfer to dps)\b/i.test(q))return makeReply(q,{},rates);
      return switchQuestion(old);
    }
    if(social.test(q)||identity.test(q)){
      const context=d.mode==='tour'?[d.tour?d.tour+' day tour':'day tour',d.pax&&'for '+d.pax+(d.pax===1?' person':' people')].filter(Boolean).join(' '):'';
      const reply=context?'Hi! I’m Kawan, Budi’s assistant. I’ve still got your '+context+' in this chat. We can keep planning, or I can help you message Budi.':'Hi! I’m Kawan, Budi’s assistant. I can help plan a Bali day tour or an airport transfer.';
      return guideReply(d,reply,'',{contact:!!context||!!d.direction,awaiting:d.awaiting});
    }
    if(contactBudi.test(q)){
      if(d.planning)return guideReply(d,'Of course. You can ask Budi directly or choose a tour first. No booking has been made.','',{contact:true,direct:true});
      if(d.mode==='tour')return guideReply(d,clips['tour-review-recorded'].text,'tour-review-recorded',{contact:true,review:true,awaiting:d.awaiting,recap:[d.tour,d.duration,d.date,d.pax&&d.pax+' people',d.place&&'pick-up: '+d.place].filter(Boolean).join(' · ')});
      if(d.direction||d.area||d.destination)return guideReply(d,'Of course. Your airport transfer details are in the draft below. You can review them before opening WhatsApp. Nothing has been sent.','',{contact:true,review:true,awaiting:d.awaiting});
      return guideReply(d,'Of course. Tap “Ask Budi on WhatsApp” below to contact him directly.','',{contact:true,direct:true});
    }
    if(!/\b(?:airport|dps|ngurah rai)\b/i.test(q)&&/\b(?:multi[ -]day|several days|island trip|nusa penida|nusa lembongan|hotel[ -]to[ -]hotel|hotel transfer|port transfer|fast boat|ferry)\b/i.test(q)){return guideReply(d,'Budi can help with those trips. I can guide you through standard private day tours and airport transfers here. For an island trip, multi-day itinerary or hotel and port transfer, use the full trip enquiry form or ask Budi directly. Your current chat details have not been changed.','',{contact:true,direct:true});}
    if(meetingIntent.test(q)&&!priceIntent.test(q)&&(d.mode!=='tour'||/\b(?:airport|arrival|arrivals|dps|ngurah rai)\b/i.test(q)))return guideReply(d,guideLines.meeting,'meeting-recorded',{contact:true,direct:true});
    if(!/\b(?:already booked|my booking|our booking|refund|cancel|where is (?:my|our|the) driver|deposit|payment)\b/i.test(q)){
      const explicitAirport=/\b(?:airport|ngurah rai|dps)\b/i.test(q);
      if(!explicitAirport&&!/\b(?:transfer|shuttle|ferry|fast boat)\b/i.test(q)&&(old.mode==='tour'||dayTourIntent.test(q)||uluwatuOuting(q)||fireShow.test(q)||/\b(?:tour|day trip)\s+(?:to|in|around|of)\s+\p{L}/iu.test(q)))return tourReply(q,old);
      if(old.mode==='tour'&&explicitAirport)return makeReply(q,{},rates);
    }
    if(needsHuman.test(q)||/\bwhere is (?:my|our|the) driver\b/i.test(q))return guideReply(d,'Please contact Budi directly to check a booking, availability or payment. I can’t confirm, change or cancel bookings or promise a refund.','',{contact:true,direct:true});
    const planned=airportRoute(q,d);
    const area=routeMention(planned?.destination||q,rates);
    if(area.ambiguous&&!planned)return {state:d,answer:'Which one is your hotel or villa area for this transfer? Give me one destination and I can look up its airport guide fare.'};
    const arrival=arrivalIntent.test(q),departure=departureIntent.test(q),returning=returnIntent.test(q),special=extraRoute.test(q);
    const requested=returning||arrival&&departure?'Return airport transfers':departure?'Airport departure drop-off':arrival?'Airport arrival pickup':null;
    if(requested&&d.direction&&requested!==d.direction){delete d.date;delete d.bags;delete d.stops;delete d.destination;}
    if(requested)d.direction=requested;
    if(planned){
      d.stops=planned.stops;d.destination=planned.destination;
      if(d.stops.length)d.direction='Airport arrival pickup';
      if(area.single)d.area=area.single;else delete d.area;
    }else if(area.single&&!d.stops?.length&&(!special||!priceIntent.test(q)))d.area=area.single;
    const barePax=(!planned&&d.stops?.length&&(d.awaiting==='pax'||d.pax&&/^(?:actually|make that|change)/i.test(q)))?q.match(/^(?:(?:actually[, ]+)?(?:make that|make it|change (?:it|that) to)\s+|actually[, ]+)?(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)[.!? ]*$/i)?.[1]:'';
    const pax=partySize(q)||(barePax?(numbers.includes(barePax.toLowerCase())?numbers.indexOf(barePax.toLowerCase())+1:Number(barePax)):null);if(pax>=1&&pax<=50)d.pax=pax;
    const date=q.match(new RegExp(String.raw`\b(?:\d{1,2}\s+(?:`+months+String.raw`)|(?:`+months+String.raw`)\s+\d{1,2})(?:\s+\d{4})?\b`,'i'))?.[0]||q.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
    if(date)d.date=date;
    const flight=q.match(/\bflight\s+(?:number\s+)?([A-Z][A-Z0-9]\s?\d{2,4})\b/i)?.[1]||q.match(/^(?:[A-Z][A-Z0-9]\s?\d{2,4})$/)?.[0];
    if(flight)d.flight=flight.toUpperCase().replace(/\s/g,'');
    const bags=q.match(/\b(no|\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:(?:large|small|checked|cabin)\s+)?(?:suitcases?|bags?|pieces of luggage)\b/i)?.[0]||q.match(/\b(?:no|hand|cabin|light) luggage\b/i)?.[0];
    if(bags)d.bags=bags;
    if(d.stops?.length){
      const skipped=unknownTripDetail.test(q)&&d.awaiting;
      if(skipped)d.skipped={...d.skipped,[skipped]:true};
      const follow=travelProgress(d);
      const recap='Bali airport'===follow.route?'':'Route: '+follow.route+'.';
      const details=follow.known.length?' '+follow.known.join(' · ')+'.':'';
      if(routeSummaryIntent.test(q)||/^(?:yes|looks good|that['’]?s right|all good|correct)[.! ]*$/i.test(q)&&!follow.question){
        return guideReply(d,recap+details+' The WhatsApp draft is ready for you to review. Budi confirms availability and price.','',{contact:true,awaiting:follow.question?d.awaiting:''});
      }
      let intro=planned||!old.stops?.length?'I’ve noted this route: '+follow.route+'.':skipped?'No problem. We can leave that open for now.':details?'Got it.'+details:'I’m still working with this route: '+follow.route+'.';
      if(planned||!old.stops?.length||priceIntent.test(q))intro+=' Budi can confirm whether the stop is possible and quote the whole trip.';
      const next=follow.question||'The WhatsApp draft has your route and trip details. You can review it before contacting Budi.';
      return guideReply(d,intro+' '+next,'',{contact:true,awaiting:d.awaiting});
    }
    if(planned&&!planned.stops.length)return guideReply(d,'I’ve removed the stop. The route is now Bali airport → '+d.destination+'. Budi can confirm the price.','',{contact:true});
    if(returning||arrival&&departure)return {state:d,answer:'Yes, Budi can arrange arrival and departure transfers together. He’ll quote the total for both legs. For a return quote, include both dates, your hotel, group size and flight details if you have them.'};
    if(special)return {state:d,answer:'Budi will need to check that request separately. Tell him your exact route and any extra stops, luggage, child seat or access needs. The airport guide fares aren’t a quote for those extras.'};
    const simplePriceFollowup=/^(?:(?:and )?(?:how much(?: (?:is it|would it cost))?|what(?:'s| is) the (?:price|fare|cost)|(?:price|fare|cost)))[.!? ]*$/i.test(q);
    if(priceIntent.test(q)&&d.area&&(area.single||simplePriceFollowup)){
      const missing=[!d.date&&(d.direction==='Airport departure drop-off'?'departure date':'travel date'),!d.pax&&'number of passengers',!d.bags&&'luggage'].filter(Boolean);
      const more=missing.length===2?missing.join(' and '):missing.length>2?missing.slice(0,-1).join(', ')+', and '+missing.at(-1):missing[0];
      if(d.direction==='Return airport transfers')return {state:d,answer:'Budi will quote your two transfers together. The published one-way guide fare for '+d.area+' is '+rates[d.area]+'; that’s not a return price.'};
      if(d.area==='Sanur'&&d.direction!=='Airport departure drop-off'&&rates.Sanur===sanurGuideFare){
        return guideReply(d,guideLines.sanur,'sanur-guide',{contact:true});
      }
      return {state:d,answer:'TBT’s published one-way airport guide fare for '+d.area+' is '+rates[d.area]+'. Budi can confirm the vehicle and final fare'+(d.pax?' for '+d.pax+' '+(d.pax===1?'person':'people'):'')+'. '+(more?'Could you share the '+more+'?':'You can review the WhatsApp draft below.')};
    }
    if(priceIntent.test(q))return {state:d,answer:'Which Bali area is your hotel or villa in? I can look up a published airport guide fare where one is listed. Budi confirms the final price.'};
    if(quoteIntent.test(q)&&!requested&&!area.single)return guideReply(d,guideLines.quote,'quote-guide',{contact:true});
    if(d.area&&(area.single||pax||date||bags||requested))return {state:d,answer:'I’ve noted '+[d.area,d.pax&&d.pax+' '+(d.pax===1?'passenger':'passengers'),d.date,d.bags].filter(Boolean).join(' · ')+'. You can review the WhatsApp draft below. Add the hotel name, flight number and time in WhatsApp if you know them.'};
    if(/\b(?:details|flight number|no flight|what.*need|quote|book)\b/i.test(q))return {state:d,answer:'For a quote, tell Budi your travel date, hotel or villa, passenger count and luggage. Add your flight number and scheduled Bali time if you know them. No flight number yet? You can still ask for a quote.'};
    return guideReply(d,'I can help with airport guide fares and transfer enquiries. For anything else, ask Budi directly.','',{contact:true,direct:true});
  }
  function makeDraft(d){
    if(d.mode==='tour'){
      if(d.pendingTour||d.planning)return '';
      const notes=tourNotes(d);
      return ['Hi Budi, could I get a quote for a private Bali day tour?',d.tour&&'Tour area: '+d.tour,d.duration&&'Tour length: '+d.duration,d.guest&&'Name: '+d.guest,d.date&&'Travel date: '+d.date,d.pax&&'Passengers: '+d.pax+(d.groupNotes?' ('+d.groupNotes+')':''),d.place&&'Pick-up hotel or area: '+d.place,notes.length&&'Preferences: '+notes.join('; '),d.bags&&'Other requests: '+d.bags,'Please confirm availability, pickup arrangements and total price. Thank you.'].filter(Boolean).join('\n');
    }
    return ['Hi Budi, could I get a quote for a Bali airport transfer?',d.direction&&'Transfer: '+d.direction,d.stops?.length&&'Stops in order: '+d.stops.join(' → '),d.destination&&!d.area&&!d.place&&'Final destination: '+d.destination,d.place?'Hotel or area: '+d.place:d.area&&'Hotel area: '+d.area,d.date&&'Travel date: '+d.date,d.pax&&'Passengers: '+d.pax,d.flight&&'Flight: '+d.flight,d.time&&'Scheduled flight time in Bali: '+d.time,d.guest&&'Name: '+d.guest,d.bags&&'Luggage or requests: '+d.bags,'Please confirm availability, vehicle and total price. Thank you.'].filter(Boolean).join('\n');
  }
  function localEnglishVoice(list){
    const english=(list||[]).filter(v=>v.localService===true&&/^en(?:[-_]|$)/i.test(v.lang||''));
    return english.find(v=>/^en[-_]au$/i.test(v.lang)&&/enhanced|premium|natural/i.test(v.name||''))||english.find(v=>/^en[-_]au$/i.test(v.lang))||english.find(v=>/enhanced|premium|natural/i.test(v.name||''))||english.find(v=>v.default)||english[0]||null;
  }
  function deviceLine(voices,Utterance,text){
    const voice=localEnglishVoice(voices);
    if(!voice||typeof Utterance!=='function'||!text.trim())return null;
    const line=new Utterance(text);
    line.voice=voice;line.lang=voice.lang;line.rate=0.95;line.pitch=1;line.volume=1;
    return line;
  }
  // Prefer an entire approved recording; otherwise speak the complete written response with an explicitly local device voice.
  function voicePlan(key,text,voices,Utterance){
    if(recordedVoiceMatch(key,text)==='full')return {kind:'recorded',key};
    const line=deviceLine(voices,Utterance,text);
    return line?{kind:'device',line}:{kind:'unavailable'};
  }
  function recordedGuidance(q,result){
    const exact=pickClip(q,result);
    if(recordedVoiceMatch(exact,result.answer)!=='none')return exact;
    const state=result.state||{},route=state.tour||state.plan?.discussed||state.plan?.recommended;
    if(/\b(?:skip|leave out|avoid|without|no|not interested|don['’]t want|remove|include|add|put back)\b/i.test(q)&&/\b(?:noted|left|updated|keep)\b/i.test(result.answer))return 'guide-preferences';
    if(/\b(?:lunch|food stop|meal|restaurant)\b/i.test(q)&&/lunch|breaks/i.test(result.answer))return 'guide-lunch';
    if(/\b(?:walking|walk|stairs|steps|mobility|accessible|wheelchair)\b/i.test(q)&&/walking|access/i.test(result.answer))return 'guide-walking';
    if(/\b(?:how long|how far|duration|drive time|travel time)\b/i.test(q)&&/timing|traffic|hours/i.test(result.answer))return 'guide-relaxed';
    if(route&&clips['guide-'+route]&&/\b(?:tour|suggest|option|day|route|recommend)\b/i.test(result.answer))return 'guide-'+route;
    return '';
  }
  function pickClip(q,result) {
    // No generic voice snippets over a different answer.
    if(!result.clip){const key=result.promptClip;return key&&clips[key]&&result.answer.includes(clips[key].text)?key:'';}
    return clips[result.clip]?.text===result.answer?result.clip:'';
  }
  function recordedVoiceMatch(key,answer){
    const text=clips[key]?.text;
    return !text||!answer.includes(text)?'none':answer===text?'full':'excerpt';
  }
  // 25ms samples of opening, vowel width, and consonant energy from the greeting.
  const peekSpeechCues='060450460280280080050050070080080050050540840840841841841560360270270080080080080270450651662651650460350080080080271350750850840740740740840840650550360260050070070080080350460461450460350250070080070351463553651651641650550460360260070060070261250060060060040060350450560560360350250350461461370060050050040070261261261070060050070050060050080080070';
  function peekMouthAt(seconds){
    const frame=seconds*40,max=peekSpeechCues.length/3-1;
    if(!Number.isFinite(frame)||frame<0||frame>max)return [0,.55,0];
    const i=Math.floor(frame), next=Math.min(i+1,max), mix=frame-i;
    return [0,1,2].map(n=>(Number(peekSpeechCues[i*3+n])*(1-mix)+Number(peekSpeechCues[next*3+n])*mix)/9);
  }
  const peekArrivalMs=650,peekEyeContactMs=750,peekRetreatMs=580,peekWelcomeMs=8000;
  const peekVisitTimes=Object.freeze([1200,18000,42000,80000,140000,220000,340000]);
  const peekEdges=[['left','top','right'],['right','top','left'],['left','bottom','right'],['right','bottom','left']];
  const peekEdge=(start,index)=>peekEdges[start][index%peekEdges[start].length];
  function canPeek({visible,reduced,opened,recentScroll,busy,parked}){
    return visible&&!reduced&&!opened&&!recentScroll&&!busy&&!parked;
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={makeReply,makeDraft,phone,pickClip,recordedVoiceMatch,localEnglishVoice,deviceLine,voicePlan,recordedGuidance,clips,guideLines,quoteUrl,airportRoute,peekVisitTimes,peekEdge,canPeek,peekMouthAt,peekEyeContactMs,peekWelcomeMs};
  if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id);
  if(!$('kawan-airport'))return;
  const rates={...{"Kuta": "Rp 300,000", "Legian": "Rp 300,000", "Jimbaran": "Rp 300,000", "Sanur": "Rp 350,000", "Seminyak": "Rp 400,000", "Nusa Dua": "Rp 400,000", "Canggu": "Rp 450,000", "Ubud": "Rp 500,000", "Uluwatu": "Rp 500,000", "Tanah Lot": "Rp 550,000", "Padang Bai": "Rp 600,000", "Kintamani": "Rp 800,000", "Candi Dasa": "Rp 800,000", "Lovina": "Rp 900,000", "Medewi": "Rp 900,000", "Pemuteran": "Rp 1,000,000", "Amed / Tulamben": "Rp 1,000,000", "Gilimanuk": "Rp 1,100,000"},...Object.fromEntries([...document.querySelectorAll('.airport-rates .price')].filter(row=>row.querySelector('span')&&row.querySelector('strong')).map(row=>[row.querySelector('span').textContent.trim(),row.querySelector('strong').textContent.trim()]))};
  const voicePreference='tbt.kawan.airport.voice';
  let defaultVoice=true;
  try{defaultVoice=localStorage.getItem(voicePreference)!=='off';}catch(_){}
  let state={},voiceEnabled=defaultVoice,selectedClip='',currentClip='',audioRun=0,waveRun=0,frame=0;
  const panel=$('kawan-panel'),content=$('kawan-content'),messages=$('kawan-messages'),open=$('kawan-open'),form=$('kawan-form'),field=$('kawan-question'),voice=$('kawan-voice'),draft=$('kawan-draft'),status=$('kawan-audio-status'),reset=$('kawan-reset');
  const actor=$('kawan-actor'),art=actor.querySelector('img'),replay=$('kawan-replay'),handoff=$('kawan-handoff'),whatsapp=$('kawan-whatsapp'),reviewQuote=$('kawan-review-quote');
  let lastReply='',lastSpokenText='',fallbackClip='',deviceActive=null,deviceGuard=0,deviceMouthTimer=0;
  const synth=window.speechSynthesis,voiceNotice=$('kawan-voice-notice');
  function getVoices(){try{return synth?.getVoices()||[];}catch(_){return [];}}
  function announceVoice(text){voiceNotice.hidden=!text;voiceNotice.textContent=text;}
  const audio=new Audio(),reduce=window.matchMedia('(prefers-reduced-motion: reduce)'),base='/assets/kawan-concierge/';
  audio.preload='none';
  const widget=$('kawan-airport'),triggers=[...document.querySelectorAll('[data-kawan-trigger]')];
  let lastTrigger=null;
  function nearestVisibleTrigger(){
    return triggers.filter(t=>{const r=t.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.width>0;}).sort((a,b)=>Math.abs(a.getBoundingClientRect().top-innerHeight/2)-Math.abs(b.getBoundingClientRect().top-innerHeight/2))[0];
  }
  const cameo=$('kawan-cameo'),peekLine=$('kawan-peek-hello'),peekMs=5000,welcomeMs=peekWelcomeMs;
  const peekAudio=$('kawan-native-greeting'),peekTargets=[...cameo.querySelectorAll('.kawan-peek-tap')];
  const edgeStart=Math.floor(Math.random()*4);
  let openedKawan=false,peeking=false,cueTimer=0,hideTimer=0,cueIndex=0,lastScroll=-Infinity;
  let lineShown=false,arrivalTimer=0,audioGuard=0,eyeContactTimer=0,mouthFrame=0;
  let playPending=false,greetingPlayed=false,playRequest=0,nextPeekAfter=0,autoGreeting=false,ordinaryGreetingAttempted=false;
  const introductionKey='tbt.kawan.introduced.v3';
  try{greetingPlayed=sessionStorage.getItem(introductionKey)==='yes';}catch(_){}
  lineShown=greetingPlayed;
  function markGreeting(){greetingPlayed=true;lineShown=true;try{sessionStorage.setItem(introductionKey,'yes');}catch(_){}}

  let visibleMs=0,visibleFrom=document.hidden?null:performance.now();
  function foregroundElapsed(){return visibleMs+(visibleFrom===null?0:performance.now()-visibleFrom);}
  function planPeekExit(ms,after=stopPeek){
    clearTimeout(hideTimer);hideTimer=setTimeout(after,ms);
  }
  // Use the original pose pixels. Each edge has its own mouth coordinates.
  const mouthSpecs={
    side:{rect:[52,205,68,59],left:59.5,right:111.5,curve:t=>215+20*Math.sqrt(t)+5.8*Math.sin(Math.PI*t)-2*t**4,flip:1,scale:1},
    top:{rect:[126,43,102,64],left:146,right:212,curve:t=>90-29*t-4*Math.sin(Math.PI*t),flip:-1,scale:1.15},
    bottom:{rect:[153,247,131,72],left:174,right:263,curve:t=>290-17*t+13*Math.sin(Math.PI*t),flip:1,scale:1.4}
  };
  const mouths=Object.fromEntries(Object.entries(mouthSpecs).map(([key,spec])=>{
    const art=cameo.querySelector('[data-pose='+key+']'),canvas=art.querySelector('canvas');
    return [key,{...spec,canvas,image:art.querySelector('img'),ctx:canvas.getContext('2d',{willReadFrequently:true})}];
  }));
  function closePeekMouth(){
    cancelAnimationFrame(mouthFrame);mouthFrame=0;
    for(const mouth of Object.values(mouths))mouth.canvas.hidden=true;
  }
  function captureMouth(mouth){
    if(mouth.pixels)return true;
    if(!mouth.ctx||!mouth.image.complete||!mouth.image.naturalWidth)return false;
    const [x,y,w,h]=mouth.rect;
    try{
      mouth.ctx.drawImage(mouth.image,x,y,w,h,0,0,w,h);
      mouth.pixels=mouth.ctx.getImageData(0,0,w,h).data;
      mouth.result=mouth.ctx.createImageData(w,h);
      return true;
    }catch(_){return false;}
  }
  function drawMouth(mouth,open,spread,edge){
    if(open<.075||!captureMouth(mouth)){mouth.canvas.hidden=true;return;}
    const [mx,my,w,h]=mouth.rect, amount=Math.min(1,Math.max(0,(open-.075)*1.45)),out=mouth.result.data;
    for(let x=0;x<w;x++){
      const t=(mx+x-mouth.left)/(mouth.right-mouth.left);
      const arc=t>0&&t<1?Math.pow(Math.sin(Math.PI*t),.84):0;
      const center=arc?mouth.curve(t)-my:0;
      const inset=(.32-spread*.25)*Math.abs(t-.5)**2*3;
      const lift=amount*arc*(1.1+spread*1.1)*mouth.scale;
      const drop=amount*arc*Math.max(.4,10.8-inset*12)*mouth.scale;
      for(let y=0;y<h;y++){
        const idx=(y*w+x)*4,dy=(y-center)*mouth.flip;
        const cavity=dy>=-lift&&dy<=drop&&arc>0&&drop>1;
        const drift=arc?dy>drop?drop*Math.max(0,1-(dy-drop)/15):dy<-lift?-lift*Math.max(0,1-(-lift-dy)/8):0:0;
        const sy=Math.max(0,Math.min(h-1,y-mouth.flip*drift)),y0=Math.floor(sy),y1=Math.min(h-1,y0+1),mix=sy-y0;
        const from=(y0*w+x)*4,to=(y1*w+x)*4;
        let blend=0,target=[104,49,39];
        if(cavity){
          const depth=(dy+lift)/(lift+drop);
          blend=Math.min(1,(dy+lift)*.86,(drop-dy)*.88);
          if(depth<.32&&depth>.10&&t>.21&&t<.78&&amount>.44&&spread>.30){target=[245,216,187];blend*=Math.min(.85,.51+edge*.35);}
          else if(depth>.70)target=[142,65,57];
        }
        for(let c=0;c<4;c++){
          const color=mouth.pixels[from+c]*(1-mix)+mouth.pixels[to+c]*mix;
          out[idx+c]=c<3?color*(1-blend)+target[c]*blend:color;
        }
      }
    }
    mouth.ctx.putImageData(mouth.result,0,0);mouth.canvas.hidden=false;
  }
  function paintPeekMouth(){
    if(!peeking||cameo.dataset.speechStage!=='speaking'||peekAudio.ended||peekAudio.paused)return;
    const side=cameo.dataset.side;
    drawMouth(mouths[side==='top'||side==='bottom'?side:'side'],...peekMouthAt(peekAudio.currentTime));
    mouthFrame=requestAnimationFrame(paintPeekMouth);
  }
  function stopPeek(){
    const restoreFocus=(cameo.contains(document.activeElement)||document.activeElement===peekLine)&&!openedKawan&&!document.hidden;
    peeking=false;playPending=false;autoGreeting=false;playRequest++;closePeekMouth();
    clearTimeout(audioGuard);clearTimeout(eyeContactTimer);
    clearTimeout(hideTimer);clearTimeout(arrivalTimer);
    peekAudio.pause();peekLine.hidden=true;
    cameo.hidden=true;cameo.removeAttribute('data-long-peek');cameo.removeAttribute('data-arrival-complete');cameo.removeAttribute('data-speech-stage');
    peekLine.removeAttribute('data-speech-stage');
    if(restoreFocus)nearestVisibleTrigger()?.focus({preventScroll:true});
  }
  function stopCues(){clearTimeout(cueTimer);cueTimer=0;stopPeek();}
  function finishPeekSpeech(){
    if(!peeking||cameo.dataset.speechStage!=='speaking')return;
    clearTimeout(audioGuard);closePeekMouth();
    cameo.dataset.speechStage='eye-contact';peekLine.dataset.speechStage='eye-contact';
    eyeContactTimer=setTimeout(()=>{
      if(!peeking)return;
      cameo.dataset.speechStage='retreat';peekLine.dataset.speechStage='retreat';
      planPeekExit(peekRetreatMs,autoGreeting?stopPeek:openFromPeek);
    },peekEyeContactMs);
  }
  peekAudio.addEventListener('ended',finishPeekSpeech);
  peekAudio.addEventListener('pause',finishPeekSpeech);
  peekAudio.addEventListener('error',finishPeekSpeech);
  peekAudio.addEventListener('playing',()=>{
    if(cameo.dataset.speechStage==='speaking')return;
    if(!playPending||!peeking||document.hidden||openedKawan||!voiceEnabled||reduce.matches){
      peekAudio.pause();return;
    }
    playPending=false;markGreeting();peekLine.hidden=false;
    clearTimeout(hideTimer);hideTimer=0;
    cameo.dataset.speechStage='speaking';peekLine.dataset.speechStage='speaking';
    mouthFrame=requestAnimationFrame(paintPeekMouth);
    const safetyMs=Number.isFinite(peekAudio.duration)?Math.max(2000,(peekAudio.duration+2)*1000):7000;
    clearTimeout(audioGuard);audioGuard=setTimeout(()=>{peekAudio.pause();finishPeekSpeech();},safetyMs);
  });
  function openFromPeek(){
    if(peeking&&!document.hidden&&panel.hidden){lastTrigger=nearestVisibleTrigger();togglePanel(cameo.dataset.side);}
  }
  function greetFromPeek(){
    if(cameo.dataset.speechStage==='speaking'){autoGreeting=false;return;}
    if(!peeking||playPending||cameo.dataset.speechStage||document.hidden||openedKawan)return;
    if(!voiceEnabled||greetingPlayed||reduce.matches){openFromPeek();return;}
    const request=++playRequest;
    playPending=true;autoGreeting=false;
    cameo.dataset.arrivalComplete='true';
    peekLine.dataset.side=cameo.dataset.side;
    planPeekExit(welcomeMs,openFromPeek);
    if(!peekAudio.getAttribute('src'))peekAudio.src=base+'peek-hello-full.mp3';
    if(peekAudio.readyState>0)peekAudio.currentTime=0;
    // Call play synchronously from the tap so Safari receives a user gesture.
    peekAudio.play().catch(()=>{
      if(request===playRequest){emitKawan('kawan_voice_failure');openFromPeek();}
    });
  }
  peekTargets.forEach(target=>target.addEventListener('click',greetFromPeek));
  peekLine.addEventListener('click',greetFromPeek);

  function tryFirstGreeting(){
    if(!peeking||!voiceEnabled||greetingPlayed||playPending||reduce.matches||document.hidden)return;
    const request=++playRequest;
    autoGreeting=true;playPending=true;
    peekAudio.src=base+'peek-hello-full.mp3';
    peekAudio.play().catch(()=>{
      // A browser may require a user gesture. Keep the visible introduction and let them tap it.
      if(request===playRequest){playPending=false;autoGreeting=false;}
    });
  }
  // Use a real page click to request the introduction, without intercepting
  // navigation, forms, accessibility controls or any click on Kawan himself.
  document.addEventListener('click',event=>{
    if(!event.isTrusted||event.defaultPrevented||ordinaryGreetingAttempted||greetingPlayed||
       !voiceEnabled||openedKawan||document.hidden||reduce.matches||playPending)return;
    const target=event.target;
    if(!(target instanceof Element)||target.closest('a,button,input,select,textarea,label,form,nav,[role=button],[contenteditable],video,audio,#kawan-airport,#kawan-cameo,#kawan-peek-hello'))return;
    if(document.activeElement?.closest('input,textarea,select,[contenteditable]'))return;
    ordinaryGreetingAttempted=true;
    if(!peeking){
      const index=cueIndex<peekVisitTimes.length?cueIndex++:cueIndex;
      cameo.dataset.side=peekEdge(edgeStart,index);
      cameo.dataset.visitCue=String(index+1);
      peeking=true;cameo.hidden=false;
    }
    clearTimeout(arrivalTimer);
    // Make the same visible introduction promptly; don't open the chat unless tapped.
    cameo.dataset.longPeek='true';cameo.dataset.arrivalComplete='true';
    peekLine.dataset.side=cameo.dataset.side;peekLine.hidden=false;lineShown=true;
    planPeekExit(welcomeMs);
    nextPeekAfter=foregroundElapsed()+18000;armCue();
    tryFirstGreeting();
  });
  function showPeekHello(side){
    if(lineShown)return false;
    cameo.dataset.longPeek='true';peekLine.dataset.side=side;peekLine.hidden=false;
    arrivalTimer=setTimeout(()=>{if(peeking){cameo.dataset.arrivalComplete='true';lineShown=true;tryFirstGreeting();}},peekArrivalMs);
    return true;
  }
  function armCue(){
    clearTimeout(cueTimer);
    if(visibleFrom===null||openedKawan||reduce.matches||cueIndex>=peekVisitTimes.length)return;
    const delay=Math.max(0,peekVisitTimes[cueIndex]-foregroundElapsed(),nextPeekAfter-foregroundElapsed());
    cueTimer=setTimeout(()=>{
      const index=cueIndex;
      const current=window.visualViewport;
      const busy=peeking||!!document.activeElement?.closest('#airport-transfer-form, input, textarea, select, [contenteditable]')||
        !!(current&&current.height+120<window.innerHeight);
      if(canPeek({visible:!document.hidden,reduced:reduce.matches,opened:openedKawan,
        recentScroll:performance.now()-lastScroll<2100,busy,parked:false})){
        cueIndex++;
        cameo.dataset.side=peekEdge(edgeStart,index);
        cameo.dataset.visitCue=String(index+1);
        peeking=true;cameo.hidden=false;
        const welcome=showPeekHello(cameo.dataset.side);
        planPeekExit(welcome?welcomeMs:peekMs);
        nextPeekAfter=foregroundElapsed()+18000;
      }else{nextPeekAfter=foregroundElapsed()+2500;}
      armCue();
    },delay);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){visibleMs=foregroundElapsed();visibleFrom=null;stopCues();if(deviceActive){stopSpeech();announceVoice('Voice paused. Replay when you return.');}}
    else if(visibleFrom===null){visibleFrom=performance.now();armCue();}
  });
  reduce.addEventListener?.('change',()=>{if(reduce.matches)stopCues();else {armCue();}});
  document.addEventListener('focusin',()=>{if(document.activeElement?.closest('#airport-transfer-form'))stopPeek();});
  armCue();
  function showVoice(){
    voice.setAttribute('aria-pressed',String(voiceEnabled));
    voice.title=voiceEnabled?'Mute voice':'Unmute voice';voice.textContent=voiceEnabled?'Voice on':'Voice off';
    replay.setAttribute('aria-label','Replay full reply');replay.title='Replay full reply';
    replay.hidden=!voiceEnabled||!lastSpokenText;
  }
  synth?.addEventListener?.('voiceschanged',()=>{if(lastSpokenText&&voiceEnabled)showVoice();});
  showVoice();
  addEventListener('scroll',()=>{lastScroll=performance.now();if(peeking)stopPeek();},{passive:true});
  function pose(name){
    if(reduce.matches&&name!=='rest')name='rest';
    if(actor.dataset.pose===name&&art.hasAttribute('src'))return;
    actor.dataset.pose=name;
    art.src=base+({rest:'guide',thinking:'guide',wave1:'wave1',wave2:'wave2',wave3:'wave3',talk0:'talk0',mouth1:'mouth1'}[name])+'.webp?v=stand1';
  }
  function wave(){
    const run=++waveRun;
    pose('wave1');
    [['wave2',190],['wave3',370],['wave2',540],['wave3',710],['wave1',875],['rest',1040]]
      .forEach(([name,ms])=>setTimeout(()=>{if(waveRun===run&&!currentClip)pose(name);},ms));
  }
  function stopSpeech(){
    audioRun++;cancelAnimationFrame(frame);
    if(!audio.paused)audio.pause();
    clearTimeout(deviceGuard);deviceGuard=0;clearTimeout(deviceMouthTimer);
    if(deviceActive){deviceActive=null;try{synth.cancel();}catch(_){}}
    currentClip='';pose('rest');actor.removeAttribute('data-speaking');
  }
  function mouthLoop(run,key){
    if(run!==audioRun||audio.paused||audio.ended||panel.hidden)return;
    const t=audio.currentTime,mouth=key==='welcome'?(peekMouthAt(t)[0]>.18?'1':'0'):(clips[key].mouth[Math.floor(t/(clips[key].frameStep||.06))]||'0');
    if(key==='hello'&&t<.6&&mouth==='0')pose(t<.2?'wave1':t<.4?'wave2':'wave3');
    else pose(mouth==='0'?'talk0':'mouth1');
    frame=requestAnimationFrame(()=>mouthLoop(run,key));
  }
  function speak(key){
    if(!key||(key!=='welcome'&&!clips[key])||!voiceEnabled||panel.hidden)return;
    waveRun++;stopSpeech();
    const run=audioRun;
    currentClip=key;
    status.textContent='';
    const path=clips[key]?.src||base+(key==='welcome'?'peek-hello-full':key)+'.mp3';
    if(audio.getAttribute('src')!==path)audio.src=path;else audio.currentTime=0;
    audio.play().then(()=>{
      if(run!==audioRun||!voiceEnabled||panel.hidden)return;
      if(key==='welcome')markGreeting();
      emitKawan('kawan_voice_start');actor.dataset.speaking=key;
      mouthLoop(run,key);
    }).catch(()=>{
      if(run!==audioRun)return;
      emitKawan('kawan_voice_failure');stopSpeech();status.textContent='Audio is unavailable. The reply is still on screen.';
    });
  }
  audio.addEventListener('ended',stopSpeech);
  function speakDevice(line){
    if(!synth||!line||!voiceEnabled||panel.hidden)return;
    waveRun++;stopSpeech();const run=audioRun;
    deviceActive=line;currentClip='device';let spoken=false;
    announceVoice('Personalised reply · device voice');
    const done=()=>{if(run!==audioRun||deviceActive!==line)return;stopSpeech();};
    const failed=()=>{if(run!==audioRun||deviceActive!==line)return;stopSpeech();speakFallback();};
    line.onstart=()=>{if(run!==audioRun||deviceActive!==line)return;spoken=true;clearTimeout(deviceGuard);deviceGuard=setTimeout(failed,90000);actor.dataset.speaking='device';pose('talk0');};
    // Boundary events track actual speech; avoid fake mouth timing when a voice does not provide them.
    line.onboundary=e=>{if(run!==audioRun||deviceActive!==line||!spoken)return;pose('mouth1');clearTimeout(deviceMouthTimer);deviceMouthTimer=setTimeout(()=>{if(run===audioRun&&deviceActive===line)pose('talk0');},115);};
    line.onend=done;line.onerror=failed;
    deviceGuard=setTimeout(failed,7000);
    try{synth.speak(line);}catch(_){failed();}
  }
  function speakFallback(){
    if(!voiceEnabled||panel.hidden)return;
    const key=fallbackClip;
    if(key&&clips[key]){
      speak(key);announceVoice(recordedVoiceMatch(key,lastReply)==='full'?'':'Recorded guidance · full personalised answer is on screen.');
    }else{stopSpeech();announceVoice('A recording is not available for this answer. Your full answer is on screen.');}
  }
  function speakCurrentReply(){
    if(!voiceEnabled||panel.hidden||!lastSpokenText)return;
    // Prefer reliable recorded guidance whenever available; this works without installed device voices.
    if(fallbackClip&&clips[fallbackClip]){speakFallback();return;}
    const choice=voicePlan(selectedClip,lastSpokenText,getVoices(),window.SpeechSynthesisUtterance);
    if(choice.kind==='device'){speakDevice(choice.line);}
    else speakFallback();
  }
  function sizeConcierge(){
    const vv=window.visualViewport;
    const available=vv?.height||innerHeight;
    widget.style.setProperty('--kawan-view-height',available+'px');
    const keyboard=Math.max(0,innerHeight-(vv?.offsetTop||0)-available);
    widget.style.setProperty('--kawan-keyboard',keyboard+'px');
    widget.dataset.keyboard=keyboard>85?'open':'closed';
  }
  addEventListener('resize',sizeConcierge);
  window.visualViewport?.addEventListener('resize',sizeConcierge);
  window.visualViewport?.addEventListener('scroll',sizeConcierge);
  function togglePanel(edge){
    const showing=panel.hidden;
    if(showing){emitKawan('kawan_open');openedKawan=true;widget.dataset.edge=edge==='left'?'left':'right';stopCues();sizeConcierge();}
    panel.hidden=!showing;widget.hidden=!showing;
    triggers.forEach(trigger=>trigger.setAttribute('aria-expanded',String(showing)));
    if(!showing){
      openedKawan=false;
      waveRun++;stopSpeech();
      // Resume silent peeks after a pause, never replay the introduction.
      nextPeekAfter=foregroundElapsed()+18000;
      while(cueIndex<peekVisitTimes.length&&peekVisitTimes[cueIndex]<foregroundElapsed())cueIndex++;
      armCue();
      (lastTrigger||nearestVisibleTrigger())?.focus({preventScroll:true});lastTrigger=null;
      return;
    }
    for(const f of ['guide','wave1','wave2','wave3','talk0','mouth1']){const img=new Image();img.src=base+f+'.webp?v=stand1';}
    wave();
    open.focus({preventScroll:true});
  }
  open.addEventListener('click',()=>togglePanel());
  const launchKawan=event=>{if(panel.hidden){lastTrigger=event.currentTarget;const first=!greetingPlayed;togglePanel('left');if(first)speak('welcome');}};
  triggers.forEach(trigger=>trigger.addEventListener('click',launchKawan));
  widget.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();togglePanel();}});
  voice.addEventListener('click',()=>{
    voiceEnabled=!voiceEnabled;
    try{localStorage.setItem(voicePreference,voiceEnabled?'on':'off');}catch(_){}
    showVoice();
    if(voiceEnabled){if(messages.children.length)speakCurrentReply();}else{waveRun++;stopSpeech();stopPeek();status.textContent='Voice off.';announceVoice('');}
  });
  replay.addEventListener('click',()=>speakCurrentReply());
  function add(prefix,text,kind,excerpt=''){
    const p=document.createElement('p');p.className='kawan-msg'+kind;const b=document.createElement('strong');b.textContent=prefix;p.append(b);
    const start=excerpt?text.indexOf(excerpt):-1;
    if(start<0)p.append(document.createTextNode(text));
    else{
      const spoken=document.createElement('span');spoken.className='kawan-spoken-excerpt';spoken.textContent=excerpt;
      p.append(document.createTextNode(text.slice(0,start)),spoken,document.createTextNode(text.slice(start+excerpt.length)));
    }
    messages.append(p);while(messages.children.length>20)messages.firstChild.remove();return p;
  }
  const quick=$('kawan-next-replies'),farePicker=$('kawan-fares'),fareTrigger=$('kawan-check-fare'),importQuote=$('kawan-import-quote');
  const dateGroup=$('kawan-date-choice'),dateInput=$('kawan-travel-date'),useDate=$('kawan-use-date');
  const details=[...draft.querySelectorAll('[data-quote-field]')];
  const detailByKey=Object.fromEntries(details.map(input=>[input.dataset.quoteField,input]));
  const mainForm=$('airport-transfer-form'),quoteFields=['guest','place','date','pax','flight','bags'];
  let currentResult=null,pageQuoteExtras={},handoffUrl='';
  function showFarePicker(show){
    farePicker.hidden=!show;
    fareTrigger.setAttribute('aria-expanded',String(show));
  }
  fareTrigger.addEventListener('click',()=>showFarePicker(farePicker.hidden));
  $('kawan-other-fare').addEventListener('click',()=>{
    showFarePicker(false);
    field.placeholder='e.g. Airport fare to Canggu';
    field.focus({preventScroll:true});
  });
  function mainQuoteData(){
    if(!mainForm)return {};
    const data=new FormData(mainForm);
    const hotel=[data.get('hotel'),data.get('area')].map(v=>String(v||'').trim()).filter(Boolean).join(', ');
    const flight=String(data.get('flight')||'').trim(),date=String(data.get('date')||'').trim();
    const direction=String(data.get('direction')||'').trim(),pax=String(data.get('passengers')||'').trim();
    const bags=String(data.get('notes')||'').trim();
    const time=String(data.get('time')||'').trim(),guest=String(data.get('guest')||'').trim();
    return {place:hotel,date,pax:hotel||flight||date||direction||guest||pax!=='2'?pax:'',flight,bags,direction,time,guest};
  }
  function updateHandoff(){
    if(!currentResult)return;
    if(state.pendingTour||state.planning&&!currentResult.direct){
      draft.hidden=true;draft.open=false;handoff.hidden=true;handoffUrl='';
      $('kawan-draft-text').textContent='';return;
    }
    const direct=!!currentResult.direct, tour=state.mode==='tour';
    for(const k of ['flight','stops'])detailByKey[k].closest('label').hidden=tour;
    for(const k of ['tour','duration'])detailByKey[k].closest('label').hidden=!tour;
    const showDraft=!direct&&(currentResult.contact||Object.keys(state).length>0||details.some(e=>e.value.trim()));
    const d={...pageQuoteExtras,...state};
    for(const input of details){
      const k=input.dataset.quoteField;
      const v=input.value.replace(/[\r\n]+/g,' ').trim().slice(0,input.maxLength>0?input.maxLength:100);
      if(k==='pax'){
        if(String(d.pax??'')!==v)delete d.groupNotes;
        d.pax=/^\d{1,2}$/.test(v)&&Number(v)>=1&&Number(v)<=50?Number(v):null;
      }else if(k==='stops'){
        d.stops=v.split(/\s*(?:;|→)\s*/).filter(Boolean).slice(0,4);
      }else if(k==='place'){
        d.place=v;
        if(!v)delete d.area;
      }else d[k]=v;
    }
    const body=showDraft?makeDraft(d):'';
    const missing=tour?[!d.tour&&'tour area',!d.date&&'date',!d.pax&&'passengers',!d.place&&'pickup hotel or area'].filter(Boolean):[!d.date&&'date',!d.pax&&'passengers',!d.place&&!d.area&&!d.destination&&'hotel or area'].filter(Boolean);
    $('kawan-draft-status').textContent=missing.length?'Still to confirm: '+missing.join(', ')+'. You can ask Budi even if you don’t know everything.':'Your main trip details are ready to review. Budi still confirms price and availability.';
    draft.hidden=!showDraft;
    if(!showDraft)draft.open=false;
    $('kawan-draft-text').textContent=body;
    const page=mainQuoteData();
    importQuote.hidden=tour||!quoteFields.some(k=>page[k]&&!detailByKey[k].value)&&!['direction','time'].some(k=>page[k]&&pageQuoteExtras[k]!==page[k]);
    handoff.hidden=!(showDraft||currentResult.contact);
    reviewQuote.hidden=!showDraft||draft.open;
    whatsapp.hidden=showDraft&&!draft.open;
    if(handoff.hidden||whatsapp.hidden)handoffUrl='';
    else{
      whatsapp.textContent=showDraft?'Open quote draft in WhatsApp':'Ask Budi on WhatsApp';
      handoffUrl=quoteUrl(body);
    }
  }
  whatsapp.addEventListener('click',()=>{
    if(whatsapp.hidden||handoff.hidden||!handoffUrl)return;
    emitKawan('kawan_whatsapp_handoff');
    if(['www.tbtbalitours.com','tbtbalitours.com'].includes(location.hostname)&&typeof window.gtag==='function')
      window.gtag('event','whatsapp_click',{page_path:location.pathname,click_source:'kawan_concierge',link_text:'Kawan WhatsApp handoff',transport_type:'beacon'});
    window.open(handoffUrl,'_blank','noopener,noreferrer');
  });
  reviewQuote.addEventListener('click',()=>{
    if(draft.hidden)return;
    emitKawan('kawan_review');draft.open=true;updateHandoff();
    const summary=draft.querySelector('summary');
    summary.focus({preventScroll:true});revealInConcierge(summary);
  });
  draft.addEventListener('toggle',updateHandoff);
  details.forEach(input=>{
    input.addEventListener('input',updateHandoff);
    // Edits in the review form carry forward into the conversation, not only the WhatsApp text.
    input.addEventListener('change',()=>{
      if(!currentResult||state.pendingTour||state.planning)return;
      const k=input.dataset.quoteField;
      const v=input.value.replace(/[\r\n]+/g,' ').trim().slice(0,input.maxLength>0?input.maxLength:100);
      if(k==='pax'){
        const pax=/^\d{1,2}$/.test(v)&&Number(v)>=1&&Number(v)<=50?Number(v):null;
        if(pax!==state.pax)delete state.groupNotes;
        if(pax)state.pax=pax;else delete state.pax;
      }else if(k==='stops'){state.stops=v.split(/\s*(?:;|→)\s*/).filter(Boolean).slice(0,4);}
      else if(v)state[k]=v;else{delete state[k];if(k==='place')delete state.area;}
      if(state[k]&&state.skipped)delete state.skipped[k];
      updateHandoff();
    });
  });
  importQuote.addEventListener('click',()=>{
    const page=mainQuoteData();
    for(const key of quoteFields)if(page[key]&&!detailByKey[key].value)detailByKey[key].value=page[key];
    for(const key of ['direction','time'])if(page[key])pageQuoteExtras[key]=page[key].replace(/[\r\n]+/g,' ').slice(0,100);
    updateHandoff();
    if(importQuote.hidden)draft.querySelector('summary').focus({preventScroll:true});
  });
  function revealInConcierge(node){
    const view=content.getBoundingClientRect(),item=node.getBoundingClientRect();
    if(item.top<view.top+8||item.height>content.clientHeight-16)content.scrollTop+=item.top-view.top-8;
    else if(item.bottom>view.bottom-8)content.scrollTop+=item.bottom-view.bottom+8;
  }
  function baliToday(){
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Makassar',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const date=Object.fromEntries(parts.map(part=>[part.type,part.value]));
    return [date.year,date.month,date.day].join('-');
  }
  function showDateChoice(show){
    dateGroup.hidden=!show;
    if(!show||dateInput.min!==baliToday())dateInput.value='';
    if(show)dateInput.min=baliToday();
    useDate.disabled=!dateInput.value||!dateInput.validity.valid;
  }
  dateInput.addEventListener('input',()=>{useDate.disabled=!dateInput.value||!dateInput.validity.valid;});
  useDate.addEventListener('click',()=>{
    if(dateGroup.hidden||!dateInput.value||!dateInput.validity.valid)return;
    const value=dateInput.value;
    ask(value);
    field.focus({preventScroll:true});
  });
  function ask(raw){
    const q=raw.trim().slice(0,300);if(!q)return;
    add('You',q,' kawan-you');
    emitKawan('kawan_question');
    const previous=state,result=makeReply(q,state,rates);state=result.state;
    if(result.answer.startsWith('I can help with airport guide fares and transfer enquiries. For anything else')||result.answer.startsWith('Budi can help with those trips. I can guide you'))emitKawan('kawan_unanswered');
    if(result.review&&!draft.open)emitKawan('kawan_review');
    if(previous.mode!==state.mode){pageQuoteExtras={};draft.open=false;details.forEach(input=>input.value='');}
    for(const [key,src] of Object.entries({tour:'tour',duration:'duration',guest:'guest',place:state.mode==='tour'?'place':'area',date:'date',pax:'pax',bags:'bags',flight:'flight'})){
      if(state[src]!==previous[src]&&(state[src]||previous[src]))detailByKey[key].value=state[src]||'';
    }
    if(JSON.stringify(previous.stops)!==JSON.stringify(state.stops))detailByKey.stops.value=(state.stops||[]).join('; ');
    if(state.destination&&!state.area&&state.destination!==previous.destination)detailByKey.place.value=state.destination;
    lastReply=result.answer;selectedClip=pickClip(q,result);fallbackClip=recordedGuidance(q,result);
    lastSpokenText=[lastReply,...[result.detailNote,result.recap,result.nextQuestion].filter(x=>x&&!lastReply.includes(x))].join(' ');
    const reply=add('Kawan',lastReply,'');
    if(fallbackClip&&recordedVoiceMatch(fallbackClip,lastReply)!=='full')add('Spoken guidance',clips[fallbackClip].text,' kawan-summary');
    if(result.detailNote)add('Tour details',result.detailNote,' kawan-summary');
    if(result.recap)add('Your enquiry',result.recap,' kawan-summary');
    const nextDetail=result.nextQuestion?add('Next detail',result.nextQuestion,' kawan-summary'):null;
    showVoice();
    if(voiceEnabled&&lastSpokenText){speakCurrentReply();}
    else{
      waveRun++;stopSpeech();status.textContent='';
      if(!reduce.matches){pose('thinking');const run=waveRun;setTimeout(()=>{if(waveRun===run&&!currentClip)pose('rest');},280);}
    }
    currentResult=result;if(result.review)draft.open=true;updateHandoff();
    const switchChoice=$('kawan-switch-choice');
    switchChoice.replaceChildren();
    for(const label of result.switchChoices||[]){
      const b=document.createElement('button');b.type='button';b.className='kawan-outline';b.textContent=label;
      b.addEventListener('click',()=>{ask(label);field.focus({preventScroll:true});});switchChoice.append(b);
    }
    switchChoice.hidden=!result.switchChoices?.length;
    quick.hidden=!result.awaiting||!!state.pendingTour||result.awaiting==='planner-choice';
    const chooseDate=result.awaiting==='date'&&!(result.direct||result.review)&&(!state.mode||(result.answer.includes(clips['tour-date'].text)||result.nextQuestion===clips['tour-date'].text));
    showDateChoice(chooseDate);
    reset.hidden=false;revealInConcierge(reply);if(nextDetail&&!chooseDate)revealInConcierge(nextDetail);if(chooseDate)revealInConcierge(dateGroup);
  }
  $('kawan-skip-detail').addEventListener('click',()=>{ask('I don’t know yet');if(quick.hidden)field.focus({preventScroll:true});});
  form.addEventListener('submit',e=>{e.preventDefault();ask(field.value);field.value='';});
  panel.querySelectorAll('[data-question]').forEach(b=>b.addEventListener('click',event=>{
    showFarePicker(false);
    ask(b.dataset.question);
    if(b.hasAttribute('data-quote')&&!draft.hidden){
      draft.open=true;
      revealInConcierge(draft.querySelector('summary'));
    }
    if(event.detail===0&&b.hasAttribute('data-fare'))fareTrigger.focus({preventScroll:true});
  }));
  reset.addEventListener('click',()=>{state={};quick.hidden=true;$('kawan-switch-choice').replaceChildren();$('kawan-switch-choice').hidden=true;showDateChoice(false);currentResult=null;pageQuoteExtras={};details.forEach(input=>input.value='');showFarePicker(false);messages.replaceChildren();field.value='';draft.open=false;draft.hidden=true;$('kawan-draft-text').textContent='';handoff.hidden=true;handoffUrl='';reset.hidden=true;selectedClip='';lastReply='';lastSpokenText='';fallbackClip='';announceVoice('');waveRun++;stopSpeech();status.textContent='';showVoice();content.scrollTop=0;field.focus({preventScroll:true});});
})();
