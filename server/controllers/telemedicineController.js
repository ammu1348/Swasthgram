const Telemedicine = require("../models/Telemedicine");


// ==========================
// Add Telemedicine Meeting
// ==========================
const addTelemedicine = async (req, res) => {

  try {

    const {
      doctorName,
      doctorSpecialization,
      patientName,
      meetingLink,
      meetingDate,
      meetingTime,
      status,
    } = req.body;


    const telemedicine = await Telemedicine.create({

      doctorName,
      doctorSpecialization,
      patientName,
      meetingLink,
      meetingDate,
      meetingTime,
      status,

      createdBy: req.user.id,

    });


    res.status(201).json({

      success: true,
      message: "Telemedicine meeting created successfully",
      telemedicine,

    });


  } catch (error) {

    console.error("Add Telemedicine Error:", error);


    res.status(500).json({

      success: false,
      message: "Server Error",

    });

  }

};





// ==========================
// Get All Telemedicine Meetings
// ==========================
const getTelemedicine = async (req, res) => {

  try {


    const meetings = await Telemedicine.find()
      .sort({
        createdAt: -1,
      });



    res.status(200).json({

      success: true,
      count: meetings.length,
      meetings,

    });



  } catch (error) {


    console.error("Get Telemedicine Error:", error);


    res.status(500).json({

      success: false,
      message: "Server Error",

    });


  }

};






// ==========================
// Get Single Meeting
// ==========================
const getTelemedicineById = async (req, res) => {


  try {


    const meeting = await Telemedicine.findById(
      req.params.id
    );


    if (!meeting) {

      return res.status(404).json({

        success: false,
        message: "Meeting not found",

      });

    }



    res.status(200).json({

      success: true,
      meeting,

    });



  } catch (error) {


    console.error(error);


    res.status(500).json({

      success:false,
      message:"Server Error",

    });


  }

};






// ==========================
// Update Meeting
// ==========================
const updateTelemedicine = async (req, res) => {


  try {


    const meeting =
      await Telemedicine.findById(req.params.id);



    if (!meeting) {


      return res.status(404).json({

        success:false,
        message:"Meeting not found",

      });


    }



    const updatedMeeting =
      await Telemedicine.findByIdAndUpdate(

        req.params.id,

        req.body,

        {
          new:true,
          runValidators:true,
        }

      );



    res.status(200).json({

      success:true,

      message:"Meeting updated successfully",

      telemedicine: updatedMeeting,

    });



  } catch(error) {


    console.error(error);


    res.status(500).json({

      success:false,

      message:"Server Error",

    });


  }

};







// ==========================
// Delete Meeting
// ==========================
const deleteTelemedicine = async (req,res)=>{


  try{


    const meeting =
      await Telemedicine.findById(req.params.id);



    if(!meeting){

      return res.status(404).json({

        success:false,

        message:"Meeting not found",

      });

    }



    await meeting.deleteOne();



    res.status(200).json({

      success:true,

      message:"Meeting deleted successfully",

    });



  }catch(error){


    console.error(error);


    res.status(500).json({

      success:false,

      message:"Server Error",

    });


  }


};





module.exports = {

  addTelemedicine,

  getTelemedicine,

  getTelemedicineById,

  updateTelemedicine,

  deleteTelemedicine,

};