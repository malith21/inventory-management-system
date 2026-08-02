// ============ VALIDATION RULES ============

export const ValidationRules = {
  // Email validation
  email: (value) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!value) return { valid: false, message: 'Email is required' };
    if (!emailRegex.test(value)) return { valid: false, message: 'Please enter a valid email address' };
    return { valid: true, message: '' };
  },

  // Phone validation (Sri Lankan format)
  phone: (value) => {
    const phoneRegex = /^0[0-9]{9}$/;
    if (!value) return { valid: false, message: 'Phone number is required' };
    if (!phoneRegex.test(value)) return { valid: false, message: 'Please enter a valid phone number (e.g., 0712345678)' };
    return { valid: true, message: '' };
  },

  // Required field
  required: (value, fieldName) => {
    if (!value || value.trim() === '') {
      return { valid: false, message: `${fieldName} is required` };
    }
    return { valid: true, message: '' };
  },

  // Min length
  minLength: (value, min, fieldName) => {
    if (value && value.length < min) {
      return { valid: false, message: `${fieldName} must be at least ${min} characters` };
    }
    return { valid: true, message: '' };
  },

  // Max length
  maxLength: (value, max, fieldName) => {
    if (value && value.length > max) {
      return { valid: false, message: `${fieldName} cannot exceed ${max} characters` };
    }
    return { valid: true, message: '' };
  },

  // Positive number
  positiveNumber: (value, fieldName) => {
    if (value && (isNaN(value) || value <= 0)) {
      return { valid: false, message: `${fieldName} must be a positive number` };
    }
    return { valid: true, message: '' };
  },

  // Min value
  minValue: (value, min, fieldName) => {
    if (value && (isNaN(value) || value < min)) {
      return { valid: false, message: `${fieldName} must be at least ${min}` };
    }
    return { valid: true, message: '' };
  }
};

// ============ FORM VALIDATOR ============

export const validateForm = (data, rules) => {
  const errors = {};
  let isValid = true;

  for (const [field, fieldRules] of Object.entries(rules)) {
    for (const rule of fieldRules) {
      const result = rule(data[field]);
      if (!result.valid) {
        errors[field] = result.message;
        isValid = false;
        break;
      }
    }
  }

  return { isValid, errors };
};

// ============ REAL-TIME VALIDATION ============

export const validateField = (name, value) => {
  const fieldValidations = {
    full_name: [
      (v) => ValidationRules.required(v, 'Full Name'),
      (v) => ValidationRules.minLength(v, 2, 'Full Name'),
      (v) => ValidationRules.maxLength(v, 100, 'Full Name')
    ],
    email: [
      (v) => ValidationRules.required(v, 'Email'),
      (v) => ValidationRules.email(v)
    ],
    phone_number: [
      (v) => ValidationRules.required(v, 'Phone Number'),
      (v) => ValidationRules.phone(v)
    ],
    product_name: [
      (v) => ValidationRules.required(v, 'Product Name'),
      (v) => ValidationRules.minLength(v, 2, 'Product Name'),
      (v) => ValidationRules.maxLength(v, 100, 'Product Name')
    ],
    category: [
      (v) => ValidationRules.required(v, 'Category'),
      (v) => ValidationRules.minLength(v, 2, 'Category')
    ],
    unit_price: [
      (v) => ValidationRules.required(v, 'Unit Price'),
      (v) => ValidationRules.positiveNumber(v, 'Unit Price')
    ],
    available_quantity: [
      (v) => ValidationRules.required(v, 'Available Quantity'),
      (v) => ValidationRules.minValue(v, 0, 'Available Quantity')
    ],
    quantity: [
      (v) => ValidationRules.required(v, 'Quantity'),
      (v) => ValidationRules.positiveNumber(v, 'Quantity')
    ],
    username: [
      (v) => ValidationRules.required(v, 'Username'),
      (v) => ValidationRules.minLength(v, 3, 'Username'),
      (v) => ValidationRules.maxLength(v, 50, 'Username')
    ],
    password: [
      (v) => ValidationRules.required(v, 'Password'),
      (v) => ValidationRules.minLength(v, 6, 'Password')
    ]
  };

  const rules = fieldValidations[name] || [];
  for (const rule of rules) {
    const result = rule(value);
    if (!result.valid) {
      return { valid: false, message: result.message };
    }
  }

  return { valid: true, message: '' };
};