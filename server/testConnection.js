const mongoose = require("mongoose");

const uri = "mongodb+srv://ammukumari7359_db_user:@swasthgram.bfh7eyr.mongodb.net/SwasthGram?retryWrites=true&w=majority&appName=Swasthgram";

mongoose.connect(uri)
.then(() => {
    console.log("✅ Connected Successfully!");
    process.exit(0);
})
.catch((err) => {
    console.error(err);
    process.exit(1);
    
});