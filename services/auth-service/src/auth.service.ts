import { Redis } from 'ioredis';
import { env } from './config.js';
import { signClientToken } from 'shared-common';
import authRepo from './auth.repo.js';
import { AuthResponse } from './auth.responses.js';

// Setup Redis client for publishing
const redis = new Redis(env.REDIS_URL);
redis.on('error', (err: any) => console.error('Redis Client Error in Auth-Service', err));

const login = async (email: string) => {
  const user = await authRepo.findUserByEmail(email);
  if (!user) {
    throw AuthResponse.USER_NOT_FOUND;
  }

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration

  await authRepo.createOtp({ email, code, expiresAt });

  await redis.publish('notification.events', JSON.stringify({
    type: 'otp.sent',
    payload: { email, code }
  }));

  return { success: true, message: 'One-time login code sent to your email.' };
};

const verifyOtp = async (email: string, otp: string) => {
  const otpRecord = await authRepo.findOtp(email, otp);
  if (!otpRecord) {
    throw AuthResponse.OTP_INVALID;
  }

  if (new Date() > otpRecord.expiresAt) {
    await otpRecord.destroy();
    throw AuthResponse.OTP_EXPIRED;
  }

  const user = await authRepo.findUserByEmail(email);
  if (!user) {
    throw AuthResponse.USER_NOT_FOUND;
  }

  await otpRecord.destroy();

  const clientToken = signClientToken(
    { id: user.id, role: user.role, email: user.email },
    env.CLIENT_JWT_SECRET
  );

  return {
    clientToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      profilePicture: user.profilePicture
    }
  };
};

const registerUser = async (email: string, name: string, role: string) => {
  const existingUser = await authRepo.findUserByEmail(email);
  if (existingUser) {
    throw AuthResponse.EMAIL_ALREADY_REGISTERED;
  }

  const user = await authRepo.createUser({ email, name, role });

  await redis.publish('notification.events', JSON.stringify({
    type: 'user.invited',
    payload: { email: user.email, name: user.name, role: user.role }
  }));

  return user;
};

const getAllUsers = () => authRepo.findAllUsers();

const getMe = (id: string) => {
  if (!id) throw AuthResponse.UNAUTHORIZED;
  return authRepo.findUserWithDocs(id);
};

const updateProfile = async (id: string, data: { name?: string; profilePicture?: string }) => {
  const user = await authRepo.findUserById(id);
  if (!user) {
    throw AuthResponse.USER_NOT_FOUND;
  }

  if (data.name !== undefined) user.name = data.name;
  if (data.profilePicture !== undefined) user.profilePicture = data.profilePicture;

  await user.save();
  return user;
};

const getProfileDocuments = (userId: string) => authRepo.findDocsByUserId(userId);

const createProfileDocument = async (userId: string, data: { fileName: string; fileUrl: string; fileType: string }) => {
  return authRepo.createProfileDoc({ userId, ...data });
};

const deleteProfileDocument = async (id: string, userId: string) => {
  const doc = await authRepo.findProfileDoc(id, userId);
  if (!doc) {
    throw { statusCode: 404, message: 'Document not found.' };
  }
  await doc.destroy();
  return { success: true, message: 'Document deleted successfully.' };
};

export default {
  login,
  verifyOtp,
  registerUser,
  getAllUsers,
  getMe,
  updateProfile,
  getProfileDocuments,
  createProfileDocument,
  deleteProfileDocument
};
