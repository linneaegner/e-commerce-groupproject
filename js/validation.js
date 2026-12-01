// Enkla formulärregler för checkout. Returnerar { valid, errors } där errors är
// ett objekt med fältnamn → felmeddelande.

export function isRequired(value) {
  return String(value ?? "").trim().length > 0;
}

export function isEmail(value) {
  const text = String(value ?? "").trim();
  // INFO: enkel kontroll – tillräcklig för demo, inte en komplett e-postparser
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
}

export function isPhone(value) {
  const text = String(value ?? "").trim();
  // INFO: tillåt siffror, mellanslag, + och bindestreck (minst 7 siffror)
  const digits = text.replace(/\D/g, "");
  return digits.length >= 7 && /^[+]?[\d\s-]{7,20}$/.test(text);
}

export function isPostalCode(value) {
  const text = String(value ?? "").trim();
  return text.length >= 3;
}

export function isCardNumber(value) {
  const digits = String(value ?? "").replace(/\s/g, "");
  return /^\d{13,19}$/.test(digits);
}

export function isExpiry(value) {
  const text = String(value ?? "").trim();
  return /^(0[1-9]|1[0-2])\/\d{2}$/.test(text);
}

export function isCvc(value) {
  return /^\d{3,4}$/.test(String(value ?? "").trim());
}

export function validateContact(data) {
  const errors = {};

  if (!isRequired(data.email)) {
    errors.email = "Enter your email address.";
  } else if (!isEmail(data.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!isRequired(data.firstName)) {
    errors.firstName = "Enter your first name.";
  }

  if (!isRequired(data.lastName)) {
    errors.lastName = "Enter your last name.";
  }

  if (!isRequired(data.phone)) {
    errors.phone = "Enter your phone number.";
  } else if (!isPhone(data.phone)) {
    errors.phone = "Enter a valid phone number.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateAddress(data) {
  const errors = {};

  if (!isRequired(data.street)) {
    errors.street = "Enter your street address.";
  }

  if (!isRequired(data.postalCode)) {
    errors.postalCode = "Enter your postal code.";
  } else if (!isPostalCode(data.postalCode)) {
    errors.postalCode = "Enter a valid postal code.";
  }

  if (!isRequired(data.city)) {
    errors.city = "Enter your city.";
  }

  if (!isRequired(data.country)) {
    errors.country = "Enter your country.";
  }

  const allowedShipping = ["standard", "express", "pickup"];
  if (!isRequired(data.shippingMethodId)) {
    errors.shippingMethodId = "Choose a delivery option.";
  } else if (!allowedShipping.includes(data.shippingMethodId)) {
    errors.shippingMethodId = "Choose a valid delivery option.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validatePaymentDemo(data) {
  const errors = {};

  if (!isRequired(data.cardName)) {
    errors.cardName = "Enter the name on the card.";
  }

  if (!isRequired(data.cardNumber)) {
    errors.cardNumber = "Enter a card number.";
  } else if (!isCardNumber(data.cardNumber)) {
    errors.cardNumber = "Enter a valid card number (13–19 digits).";
  }

  if (!isRequired(data.cardExpiry)) {
    errors.cardExpiry = "Enter expiry as MM/YY.";
  } else if (!isExpiry(data.cardExpiry)) {
    errors.cardExpiry = "Enter expiry as MM/YY.";
  }

  if (!isRequired(data.cardCvc)) {
    errors.cardCvc = "Enter the CVC.";
  } else if (!isCvc(data.cardCvc)) {
    errors.cardCvc = "Enter a valid CVC (3–4 digits).";
  }

  if (data.paymentOutcome !== "success" && data.paymentOutcome !== "fail") {
    errors.paymentOutcome = "Choose a demo payment result.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
