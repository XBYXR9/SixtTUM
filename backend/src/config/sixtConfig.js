import dotenv from 'dotenv';

dotenv.config();

export const SIXT_BASE_URL = import.meta.env.SIXT_BASE_URL || 'https://hackatum25.sixt.io';
export const SIXT_API_KEY = import.meta.env.SIXT_API_KEY;
