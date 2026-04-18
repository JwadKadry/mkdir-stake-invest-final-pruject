const { MongoClient } = require("mongodb");

const uri = process.env.MONGO_URI;

async function run() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    await client.db("admin").command({ ping: 1 });
    console.log("MongoDB connected successfully");
  } catch (err) {
    console.error("MongoDB connection failed:");
    console.error(err);
  } finally {
    await client.close();
  }
}

run();
