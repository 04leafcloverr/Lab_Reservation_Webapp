const logActivity = require("../utils/auditLogger");

const text = (min,max,pattern) => v => typeof v === 'string' && v.length >= min && v.length <= max && (!pattern || pattern.test(v));
const integer = (min,max) => v => (typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v))) && Number.isSafeInteger(Number(v)) && Number(v)>=min && Number(v)<=max;
const optional = fn => v => v === undefined || fn(v);
const password = v => text(1,72)(v) && Buffer.byteLength(v)<=72;
const strong = v => password(v) && /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(v);
const id = text(24,24,/^[a-fA-F0-9]{24}$/);
const studentId = text(8,8,/^\d{8}$/);
const email = text(3,254,/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
const name = text(1,100,/^[^<>\x00-\x1f]+$/);
const date = v => text(10,10,/^\d{4}-\d{2}-\d{2}$/)(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
const bool = v => [true,false,'true','false'].includes(v);
const slots = require('../models/Reservation').TIME_SLOTS;
const booking = {labNumber:integer(1,3),seatNumber:integer(1,12),date,startTime:v=>slots.includes(v),duration:integer(1,9),isAnonymous:optional(bool)};
const profile = {firstName:optional(name),lastName:optional(name),college:optional(name),course:optional(name),courseCode:optional(text(0,50)),description:optional(text(0,1000)),avatar:optional(v=>v===null || text(0,2048)(v)),isHidden:optional(v=>typeof v==='boolean'),darkMode:optional(v=>typeof v==='boolean')};
const identity = {idNumber:studentId,email,firstName:name,lastName:name,college:name};
const validate = (source, rules) => async (req, res, next) => {
    const data = req[source] || {};

    for (const [key, check] of Object.entries(rules)) {
        if (!check(data[key])) {
            await logActivity(req, "VALIDATION", "FAILURE", `Invalid ${key}.`);
            return res.status(400).json({ error: `Invalid ${key}` });
        }
    }
    
    next();
};
module.exports={validate,text,integer,optional,password,strong,id,studentId,email,name,date,bool,booking,profile,identity};
