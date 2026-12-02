const fetch = require('node-fetch'); // or global fetch
async function run() {
  const res = await fetch('https://www.kingdomflix.name.ng/api/live-check');
  const data = await res.json();
  console.log("LIVE STREAMS COUNT:", data.liveStreams?.length);
  console.log("TOP 3:", data.liveStreams?.slice(0, 3).map(s => ({ title: s.title, channel: s.channelTitle, vid: s.videoId, featured: s.isFeaturedPastor })));
}
run();
