export const AuthResponse = {
  USER_NOT_FOUND: {
    statusCode: 404,
    message: "No account found with this email. Please contact your administrator."
  },
  OTP_INVALID: {
    statusCode: 400,
    message: "Invalid verification code."
  },
  OTP_EXPIRED: {
    statusCode: 400,
    message: "Verification code has expired."
  },
  FORBIDDEN: {
    statusCode: 403,
    message: "Only administrators can create accounts."
  },
  EMAIL_ALREADY_REGISTERED: {
    statusCode: 400,
    message: "Email is already registered."
  },
  UNAUTHORIZED: {
    statusCode: 401,
    message: "Not logged in."
  }
};
