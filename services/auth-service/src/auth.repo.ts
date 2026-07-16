import { User, ProfileDocument, Otp } from 'shared-db';

const findUserByEmail = (email: string) => User.findOne({ where: { email } });

const createOtp = (data: { email: string; code: string; expiresAt: Date }) => Otp.create(data);

const findOtp = (email: string, code: string) => Otp.findOne({ where: { email, code } });

const createUser = (data: { email: string; name: string; role: string }) => User.create(data);

const findAllUsers = () => User.findAll({ order: [['createdAt', 'DESC']] });

const findUserWithDocs = (id: string) => 
  User.findByPk(id, {
    include: [{ model: ProfileDocument, as: 'profileDocuments' }]
  });

const findUserById = (id: string) => User.findByPk(id);

const findDocsByUserId = (userId: string) => ProfileDocument.findAll({ where: { userId } });

const createProfileDoc = (data: { userId: string; fileName: string; fileUrl: string; fileType: string }) =>
  ProfileDocument.create(data);

const findProfileDoc = (id: string, userId: string) =>
  ProfileDocument.findOne({ where: { id, userId } });

export default {
  findUserByEmail,
  createOtp,
  findOtp,
  createUser,
  findAllUsers,
  findUserWithDocs,
  findUserById,
  findDocsByUserId,
  createProfileDoc,
  findProfileDoc
};
