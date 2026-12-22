const BASE = "https://sandbox.sslcommerz.com";
const store = () => ({
  store_id: process.env.SSL_STORE_ID,
  store_passwd: process.env.SSL_STORE_PASSWORD,
});

export const initPayment = async (data) => {
  const res = await fetch(`${BASE}/gwprocess/v4/api.php`, {
    method: "POST",
    body: new URLSearchParams({ ...store(), ...data }),
  });
  return res.json();
};

export const validatePayment = async (valId) => {
  const query = new URLSearchParams({ ...store(), val_id: valId, format: "json" });
  const res = await fetch(`${BASE}/validator/api/validationserverAPI.php?${query}`);
  return res.json();
};