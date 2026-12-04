/* All data is invented for a fictional co-op. Port names are real. */
const PORTS={
  SHA:{name:'Shanghai',country:'China',xy:[40,400]}, NGB:{name:'Ningbo',country:'China',xy:[130,400]},
  SIN:{name:'Singapore',country:'Singapore',xy:[260,400]}, CMB:{name:'Colombo',country:'Sri Lanka',xy:[390,400]},
  JEA:{name:'Jebel Ali',country:'UAE',xy:[552,242]}, PSD:{name:'Port Said',country:'Egypt',xy:[710,400]},
  ALG:{name:'Algeciras',country:'Spain',xy:[810,400]}, ANT:{name:'Antwerp',country:'Belgium',xy:[880,330]},
  RTM:{name:'Rotterdam',country:'Netherlands',xy:[880,250]}, HAM:{name:'Hamburg',country:'Germany',xy:[940,190]}
};
/* schematic geometry (968 x 640 frame), lifted from the Figma diagram */
const ROUTES={
  FEN:{name:'Far East–North Europe',d:'M40 400H130H260H390H710H810L880 330V250L940 190',stops:['SHA','NGB','SIN','CMB','PSD','ALG','RTM','HAM'],
       dots:[[40,400],[130,400],[260,400],[390,400],[710,400],[810,400],[880,250],[940,190]],trips:11},
  AGX:{name:'Asia–Gulf Express',d:'M40 393H130H260H387L545 235',stops:['SHA','NGB','SIN','JEA'],dots:[[40,393],[130,393],[260,393]],trips:7},
  AMX:{name:'Asia–Mediterranean Express',d:'M40 407H130H260H390H710H810',stops:['SHA','NGB','SIN','PSD','ALG'],dots:[[40,407],[130,407],[260,407],[710,407],[810,407]],trips:9},
  ISX:{name:'Indian Ocean Express',d:'M260 414H396L560 250',stops:['SIN','CMB','JEA'],dots:[[260,414],[395.8,414]],trips:5},
  GEX:{name:'Gulf–Europe Express',d:'M555 235L713 393H807L873 327V250',stops:['JEA','PSD','ALG','ANT','RTM'],dots:[[713,393],[807,393],[873,327],[873,250]],trips:8},
  NEX:{name:'North Europe Express',d:'M887 330V253L945 195',stops:['ANT','RTM','HAM'],dots:[[887,330],[887,253],[945,195]],trips:6}
};
const ROUTE_ORDER=['FEN','AGX','AMX','ISX','GEX','NEX'];

/* scenarios the prototype can switch between */
const SCENARIOS={
  normal:{label:'A normal day',updated:'10:42 UTC',status:{FEN:'late',AGX:'on',AMX:'on',ISX:'on',GEX:'on',NEX:'nd'},
    summary:'1 route late · 1 with no recent data', marker:{port:'CMB',kind:'late'}, problems:['CMB']},
  clear:{label:'All clear',updated:'10:42 UTC',status:{FEN:'on',AGX:'on',AMX:'on',ISX:'on',GEX:'on',NEX:'on'},
    summary:'All 6 routes on time', marker:null, problems:[]},
  feed:{label:'Live updates stopped',updated:'10:12 UTC (30 min ago)',stale:true,status:{FEN:'late',AGX:'on',AMX:'on',ISX:'on',GEX:'on',NEX:'nd'},
    summary:'Last known: 1 route late · 1 with no recent data', marker:{port:'CMB',kind:'late'}, problems:['CMB']},
  disrupted:{label:'Port Said closed',updated:'10:42 UTC',status:{FEN:'dis',AGX:'on',AMX:'dis',ISX:'on',GEX:'dis',NEX:'nd'},
    summary:'3 routes disrupted · 1 with no recent data', marker:{port:'PSD',kind:'dis'}, problems:['PSD','CMB']}
};

const PORT_ISSUES={
  CMB:{kind:'late',badge:'Late · about 2 days’ wait',headline:'too many ships waiting to unload',
       short:'Too many ships waiting to unload. New arrivals wait about 2 extra days. Affects 2 routes.',
       detail:'Ships arriving now wait about 2 extra days for a berth.',waiting:'6',clear:'about 5 Dec',
       reaches:'Reaches 1 route · 3 trips · 2 customers',
       routes:[{code:'FEN',s:'late',line:'3 of 11 trips late'},{code:'ISX',s:'on',line:'Next stop at Colombo is 8 Dec, after the jam should clear'}],
       trips:[{id:'FEN-0412',chg:'+2 days',where:'Waiting at Colombo'},{id:'FEN-0415',chg:'+2 days',where:'Heading to Colombo'},{id:'FEN-0409',chg:'+1 day',where:'Left Colombo'}],
       tripsMore:{label:'+5 ISX trips',line:'all on time'},
       customers:[{name:'Halden Home Goods',line:'14 containers on FEN-0412 · Rotterdam',container:'ORRU2047193'},{name:'Ferrow Appliances',line:'6 containers on FEN-0412 · Rotterdam',container:'ORRU3118520'}],
       note:'2,447 containers are late in total. Only these 2 customers have deliveries due before the new dates.',
       notAffected:'AGX and AMX pass Colombo without stopping. GEX and NEX don’t go near it.'},
  PSD:{kind:'dis',badge:'Closed · about 24 hours',headline:'closed after a storm',
       short:'Closed for about 24 hours after a storm. FEN, AMX and GEX can’t get through; their ships are holding at sea.',
       detail:'No ships can enter or leave until the storm passes.',waiting:'14',clear:'about 5 Dec, 10:00 UTC',
       reaches:'Reaches 3 routes · 9 trips · 5 customers',
       routes:[{code:'FEN',s:'dis',line:'Can’t pass · also delayed at Colombo'},{code:'AMX',s:'dis',line:'Can’t pass · 4 ships holding'},{code:'GEX',s:'dis',line:'Can’t pass · 2 ships holding'}],
       trips:[{id:'FEN-0409',chg:'held',where:'Holding north of Port Said'},{id:'AMX-0221',chg:'held',where:'Holding south of Port Said'},{id:'GEX-0108',chg:'held',where:'Holding at anchor'}],
       tripsMore:{label:'+6 trips',line:'held or rerouting'},
       customers:[{name:'Halden Home Goods',line:'14 containers · Rotterdam',container:'ORRU2047193'},{name:'Ferrow Appliances',line:'6 containers · Rotterdam',container:'ORRU3118520'},{name:'Marlow Textiles',line:'22 containers · Algeciras'}],
       note:'Every trip through Port Said is held. These customers have deliveries due in the next 10 days.',
       notAffected:'AGX and ISX don’t pass Port Said. NEX has no recent data, so it isn’t counted either way.'}
};

/* trips: FEN in full, other routes generated as on-time lists */
const TRIPS={
  'FEN-0412':{route:'FEN',ship:'MV Kestrel Bay',s:'late',chg:'+2 days',left:'Left Shanghai 18 Nov',boxes:812,pos:0.44,where:'Waiting at Colombo',
    line2:'Berth expected 1 Dec',line3:'Rotterdam: was 14 Dec, now 16 Dec',hold:'CMB',
    why:'Too many ships waiting to unload. This ship has been waiting offshore since 29 Nov; a berth is expected on 1 Dec.',
    sailed:'Shanghai, Ningbo, Singapore',
    stops:[{p:'CMB',tag:'Here now',what:'Waiting offshore for a berth since 29 Nov. Too many ships arrived at once.',plan:'29 Nov',now:'1 Dec',chg:'+2 days',here:true},
      {p:'PSD',tag:'Next stop',what:'Pushed back by the wait at Colombo',plan:'6 Dec',now:'8 Dec',chg:'+2 days'},
      {p:'ALG',what:'Same 2-day shift',plan:'10 Dec',now:'12 Dec',chg:'+2 days'},
      {p:'RTM',tag:'2 customers waiting here',what:'Same 2-day shift',plan:'14 Dec',now:'16 Dec',chg:'+2 days'},
      {p:'HAM',tag:'Last stop',what:'Same 2-day shift',plan:'16 Dec',now:'18 Dec',chg:'+2 days'}],
    containers:['ORRU2047193','ORRU3118520']},
  'FEN-0415':{route:'FEN',ship:'MV Harlow Strait',s:'late',chg:'+2 days',left:'Left Shanghai 23 Nov',boxes:774,pos:0.36,where:'Heading to Colombo',
    line2:'Arrives tomorrow; expect about 2 days’ wait',line3:'Rotterdam: was 19 Dec, now 21 Dec',hold:'CMB',
    why:'Arrives at Colombo tomorrow, where ships are waiting about 2 extra days for a berth.',sailed:'Shanghai, Ningbo, Singapore',
    stops:[{p:'CMB',tag:'Next stop',what:'Expect about a 2-day wait for a berth',plan:'3 Dec',now:'5 Dec',chg:'+2 days',here:true},
      {p:'PSD',what:'Pushed back by the wait at Colombo',plan:'10 Dec',now:'12 Dec',chg:'+2 days'},
      {p:'ALG',what:'Same 2-day shift',plan:'15 Dec',now:'17 Dec',chg:'+2 days'},
      {p:'RTM',what:'Same 2-day shift',plan:'19 Dec',now:'21 Dec',chg:'+2 days'},
      {p:'HAM',tag:'Last stop',what:'Same 2-day shift',plan:'21 Dec',now:'23 Dec',chg:'+2 days'}],containers:[]},
  'FEN-0409':{route:'FEN',ship:'MV Saltmarsh',s:'late',chg:'+1 day',left:'Left Shanghai 14 Nov',boxes:690,pos:0.56,where:'Left Colombo',
    line2:'Waited 1 day; now sailing to Port Said',line3:'Rotterdam: was 9 Dec, now 10 Dec',hold:'CMB',
    why:'Waited one day at Colombo before getting a berth. It is now sailing to Port Said, one day behind.',sailed:'Shanghai, Ningbo, Singapore, Colombo',
    stops:[{p:'PSD',tag:'Next stop',what:'One day behind after Colombo',plan:'2 Dec',now:'3 Dec',chg:'+1 day',here:true},
      {p:'ALG',what:'Same 1-day shift',plan:'6 Dec',now:'7 Dec',chg:'+1 day'},
      {p:'RTM',what:'Same 1-day shift',plan:'9 Dec',now:'10 Dec',chg:'+1 day'},
      {p:'HAM',tag:'Last stop',what:'Same 1-day shift',plan:'11 Dec',now:'12 Dec',chg:'+1 day'}],containers:[]}
};
const SHIPS=['MV Wrenfield','MV Corran Bay','MV Tidemere','MV Ashcombe','MV Lowmoor','MV Brackwater','MV Fenwick','MV Calder Sound','MV Holloway','MV Seren','MV Marchant','MV Quayle'];
function onTimeTrips(code,n,startIdx){ const out=[]; for(let i=0;i<n;i++){ const id=`${code}-0${(300+startIdx+i*3)}`; out.push({id,route:code,ship:SHIPS[(i+startIdx)%SHIPS.length],s:'on',where:i%2?'At sea':'In port',next:`${PORTS[ROUTES[code].stops[(i+1)%ROUTES[code].stops.length]].name} ${4+i*2} Dec`}); } return out; }

const CONTAINERS={
  ORRU2047193:{id:'ORRU 204719 3',trip:'FEN-0412',customer:'Halden Home Goods',size:'40 ft high cube',contents:'Flat-pack furniture',ref:'HHG-88213',weight:'18,400 kg',
    dest:'RTM',boxesForCustomer:14,from:'Shanghai',
    answer:'Late by 2 days. Its ship is waiting off Colombo because the port is congested. It should now reach Rotterdam on 16 December instead of 14 December.',
    facts:[['Where it is now','On MV Kestrel Bay, waiting off Colombo','Since 29 Nov'],['New arrival','Rotterdam, 16 Dec','Was 14 Dec'],['Ready to collect','17 Dec','Was 15 Dec']],
    journey:[['Loaded at Shanghai','18 Nov','done'],['Sailed via Singapore','24 Nov','done'],['Waiting off Colombo','Since 29 Nov','here'],['Unloaded at Rotterdam','16 Dec','was 14 Dec'],['Ready to collect','17 Dec','was 15 Dec']],
    next:'A berth at Colombo is expected on 1 Dec. If that slips, the dates above move with it and this page updates on its own. The customer gets a new notice only if the arrival date changes again.'},
  ORRU3118520:{id:'ORRU 311852 0',trip:'FEN-0412',customer:'Ferrow Appliances',size:'40 ft standard',contents:'Kitchen appliances',ref:'FRW-40217',weight:'21,050 kg',
    dest:'RTM',boxesForCustomer:6,from:'Ningbo',
    answer:'Late by 2 days. Its ship is waiting off Colombo because the port is congested. It should now reach Rotterdam on 16 December instead of 14 December.',
    facts:[['Where it is now','On MV Kestrel Bay, waiting off Colombo','Since 29 Nov'],['New arrival','Rotterdam, 16 Dec','Was 14 Dec'],['Ready to collect','18 Dec','Was 16 Dec']],
    journey:[['Loaded at Ningbo','19 Nov','done'],['Sailed via Singapore','24 Nov','done'],['Waiting off Colombo','Since 29 Nov','here'],['Unloaded at Rotterdam','16 Dec','was 14 Dec'],['Ready to collect','18 Dec','was 16 Dec']],
    next:'A berth at Colombo is expected on 1 Dec. If that slips, the dates above move with it and this page updates on its own.'}
};
const ROUTE_NOTES={NEX:{why:'One operator on this route hasn’t sent an update for 6 hours (since 04:40 UTC). Orrery shows the last known position and doesn’t assume it’s on time.'}};
