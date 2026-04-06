const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    await mongoose.connect("mongodb://vicky:vicky123@ac-l78cx7z-shard-00-00.v7wvkav.mongodb.net:27017,ac-l78cx7z-shard-00-01.v7wvkav.mongodb.net:27017,ac-l78cx7z-shard-00-02.v7wvkav.mongodb.net:27017/todoapp?ssl=true&replicaSet=atlas-3w6793-shard-0&authSource=admin&appName=Cluster0");

    console.log("MongoDB Connected");
  } catch (error) {
    console.log(error);
    process.exit(1);
  }
};

module.exports = connectDB;