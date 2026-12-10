const ChatHistory = require("../models/ChatHistory");


// ==========================
// Get User AI Chat History
// ==========================

const getChatHistory = async (req,res)=>{

try{


const history = await ChatHistory.find({

    user:req.user.id

})
.sort({

    createdAt:-1

});



res.status(200).json({

    success:true,

    count:history.length,

    history

});


}

catch(error){


console.log("CHAT HISTORY ERROR:",error);


res.status(500).json({

    success:false,

    message:error.message

});


}

};



module.exports = {

getChatHistory

};