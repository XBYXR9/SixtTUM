import dotenv from 'dotenv';

dotenv.config();

export const SIXT_BASE_URL = process.env.SIXT_BASE_URL || 'https://hackatum25.sixt.io';
export const SIXT_API_KEY = process.env.SIXT_API_KEY;
