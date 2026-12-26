// Mirrors the Row Level Security rules in the database. The database enforces
// them; this only decides what the dashboard shows.
export const ROLES = {
  admin: 'Administrator',
  editor: 'Editor',
  viewer: 'No admin access',
};

const ACCESS = {
  admin: ['overview', 'teams', 'players', 'fixtures', 'transfers', 'news', 'settings', 'users', 'account'],
  editor: ['overview', 'fixtures', 'news', 'account'],
  viewer: [],
};

export const canAccess = (role, section) => Boolean(ACCESS[role]?.includes(section));
export const isStaff = (role) => role === 'admin' || role === 'editor';
