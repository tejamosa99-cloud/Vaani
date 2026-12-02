import { getCustomerProfile } from "../services/customer.service.js";

// GET /api/customer   -> demo customer + their regular medicines (FAKE data)
export const getCustomer = (req, res) => res.json(getCustomerProfile());
