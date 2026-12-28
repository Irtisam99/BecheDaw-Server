import {MongoClient, Db} from "mongodb";

let connection:Promise<Db> | undefined;

const openConnection=async()=>{
    const uri=process.env.MONGODB_URI;
    if(!uri) throw new Error("MONGODB_URI is not defined in environment variables");

    const client=new MongoClient(uri);
    await client.connect();
    console.log("Connected to MongoDB");
    return client.db("bechedaw");
};

export const connectDb=()=>{
    if(!connection){
        connection=openConnection().catch((error)=>{
            connection=undefined;
            throw error;
        });
    }
    return connection;
}