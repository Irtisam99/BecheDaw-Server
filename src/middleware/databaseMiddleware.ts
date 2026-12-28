import type {RequestHandler} from "express";
import {connectDb} from "../config/db.ts";

export const databaseMiddleware:RequestHandler=async(req,res,next)=>{
    try{
        await connectDb();
        next();
    }catch(error){
        console.error("Database connection error:",error);
        res.status(500).json({message:'Database connection failed'});
    }
};