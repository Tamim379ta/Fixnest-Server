import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import { validatePayment } from "../utils/sslcommerz.js";

const goTo = (res, result) => res.redirect(303, `${process.env.CLIENT_URL}/payment/${result}`);

export const success = async (req, res) => {
  const payment = await Payment.findOne({ tranId: String(req.body.tran_id) });
  if (!payment) return goTo(res, "fail");

  // ask SSLCommerz directly; the redirect data alone can be faked
  const data = await validatePayment(String(req.body.val_id));
  const valid = ["VALID", "VALIDATED"].includes(data.status)
    && data.tran_id === payment.tranId
    && Number(data.amount) === payment.amount;
  if (!valid) return goTo(res, "fail");

  payment.status = "Valid";
  payment.valId = data.val_id;
  await payment.save();
  await Booking.updateOne({ _id: payment.booking, status: "Pending" }, { status: "Paid" });
  goTo(res, "success");
};

export const failed = async (req, res) => {
  await Payment.updateOne({ tranId: String(req.body.tran_id), status: "Initiated" }, { status: "Failed" });
  goTo(res, "fail");
};