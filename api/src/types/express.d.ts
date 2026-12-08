declare global {
  namespace Express {
    interface Request {
      // Both set by requireAuth.
      parentId?: string;
      familyId?: string;
    }
  }
}

export {};
