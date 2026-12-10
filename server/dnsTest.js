const dns = require("dns");

dns.resolveSrv("_mongodb._tcp.swasthgram.bfh7eyr.mongodb.net", (err, records) => {
    if (err) {
        console.error("DNS Error:", err);
    } else {
        console.log(records);
    }
});