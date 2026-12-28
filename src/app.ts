import express from "express";
import cors from "cors";
import {databaseMiddleware} from "./middleware/databaseMiddleware.ts";
import {errorHandler, notFound} from "./middleware/errorHandler.ts";
import {categoryRoutes} from "./modules/category/category.route.ts";
import {contactRoutes} from "./modules/contact/contact.route.ts";
import {listingRoutes} from "./modules/listing/listing.route.ts";
import {notificationRoutes} from "./modules/notification/notification.route.ts";
import {orderRoutes} from "./modules/order/order.route.ts";
import {paymentRoutes} from "./modules/payment/payment.route.ts";
import {reviewRoutes} from "./modules/review/review.route.ts";
import {sellerApplicationRoutes} from "./modules/sellerApplication/sellerApplication.route.ts";
import {statsRoutes} from "./modules/stats/stats.route.ts";
import {userRoutes} from "./modules/user/user.route.ts";
const app=express();

app.use(cors({origin:process.env.CLIENT_URL}));
app.use(express.json());

app.get("/",(req,res)=>{
    res.send("Beche Daw Server is Running")
})

app.use(databaseMiddleware);

app.get("/test",(req,res)=>{
    res.json("Database connection is successful")
})

app.use("/categories",categoryRoutes);
app.use("/contact",contactRoutes);
app.use("/listings",listingRoutes);
app.use("/notifications",notificationRoutes);
app.use("/orders",orderRoutes);
app.use("/payments",paymentRoutes);
app.use("/reviews",reviewRoutes);
app.use("/seller-applications",sellerApplicationRoutes);
app.use("/stats",statsRoutes);
app.use("/users",userRoutes);

// These two must stay last: they catch what the routes above did not handle.
app.use(notFound);
app.use(errorHandler);

export default app;