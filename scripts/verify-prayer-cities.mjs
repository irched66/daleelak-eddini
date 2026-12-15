const wilayas = [
["Adrar"],["Chlef"],["Laghouat"],["Oum El Bouaghi"],["Batna"],["Bejaia"],["Biskra"],["Bechar"],["Blida"],["Bouira"],["Tamanrasset"],["Tebessa"],["Tlemcen"],["Tiaret"],["Tizi Ouzou"],["Algiers"],["Djelfa"],["Jijel"],["Setif"],["Saida"],["Skikda"],["Sidi Bel Abbes"],["Annaba"],["Guelma"],["Constantine"],["Medea"],["Mostaganem"],["M'Sila"],["Mascara"],["Ouargla"],["Oran"],["El Bayadh"],["Illizi"],["Bordj Bou Arreridj"],["Boumerdes"],["El Tarf"],["Tindouf"],["Tissemsilt"],["El Oued"],["Khenchela"],["Souk Ahras"],["Tipaza"],["Mila"],["Ain Defla"],["Naama"],["Ain Temouchent"],["Ghardaia"],["Relizane"],["Timimoun"],["Bordj Badji Mokhtar"],["Ouled Djellal"],["Beni Abbes"],["In Salah"],["In Guezzam"],["Touggourt"],["Djanet"],["El M'Ghair"],["El Meniaa"],["Aflou"],["Barika"],["El Kantara"],["Bir El Ater"],["El Aricha"],["Ksar Chellala"],["Ain Oussera"],["Messaad"],["Ksar El Boukhari"],["Bou Saada"],["El Abiodh Sidi Cheikh"]
];
const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Algiers",day:"2-digit",month:"2-digit",year:"numeric"}).formatToParts(new Date());
const dd = parts.find(x=>x.type==="day").value;
const mm = parts.find(x=>x.type==="month").value;
const yyyy = parts.find(x=>x.type==="year").value;
const datePath = `${dd}-${mm}-${yyyy}`;
if (wilayas.length !== 69) throw new Error(`Expected 69 wilayas, found ${wilayas.length}`);
const failed = [];
for (const [city] of wilayas) {
  const url = new URL(`https://api.aladhan.com/v1/timingsByCity/${datePath}`);
  url.searchParams.set("city", city);
  url.searchParams.set("country", "Algeria");
  url.searchParams.set("method", "19");
  url.searchParams.set("school", "0");
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const payload = await response.json();
    const timings = payload?.data?.timings;
    const valid = response.ok && payload?.code === 200 && ["Fajr","Dhuhr","Asr","Maghrib","Isha"].every(k => /^\d{2}:\d{2}/.test(timings?.[k] || ""));
    if (!valid) failed.push({city,status:response.status,apiCode:payload?.code,message:payload?.status});
  } catch (error) { failed.push({city,error:String(error)}); }
  await new Promise(resolve => setTimeout(resolve,250));
}
const globalPlaces = [
  ["Paris","France"],
  ["London","United Kingdom"],
  ["Tokyo","Japan"],
  ["New York","United States"],
  ["Dubai","United Arab Emirates"],
  ["Jakarta","Indonesia"]
];
for (const [city,country] of globalPlaces) {
  const url = new URL("https://api.aladhan.com/v1/timingsByCity");
  url.searchParams.set("city", city);
  url.searchParams.set("country", country);
  url.searchParams.set("method", "3");
  url.searchParams.set("school", "0");
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const payload = await response.json();
    const timings = payload?.data?.timings;
    const valid = response.ok && payload?.code === 200 && ["Fajr","Dhuhr","Asr","Maghrib","Isha"].every(k => /^\\d{2}:\\d{2}/.test(timings?.[k] || ""));
    if (!valid) failed.push({city,country,status:response.status,apiCode:payload?.code,message:payload?.status});
    else console.log(`Global city OK: ${city}, ${country} · timezone: ${payload?.data?.meta?.timezone || "not supplied"}`);
  } catch (error) { failed.push({city,country,error:String(error)}); }
  await new Promise(resolve => setTimeout(resolve,250));
}
console.log(`Checked ${wilayas.length} Algerian wilayas and ${globalPlaces.length} international cities for prayer-time coverage; failures: ${failed.length}`);
if (failed.length) { console.error(JSON.stringify(failed,null,2)); process.exit(1); }
