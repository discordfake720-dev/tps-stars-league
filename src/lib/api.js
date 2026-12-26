// All reads and writes to Supabase go through this file.
import { supabase } from './supabase';

const PAGE = 1000;

function friendly(error) {
  if (!error) return null;
  if (error.code === '42501') return new Error('Your account does not have permission to do that.');
  if (error.code === '23505') return new Error('That already exists. Check for a duplicate name or shirt number.');
  if (error.code === '23503')
    return new Error('This record is used elsewhere (for example a team with fixtures), so it cannot be deleted. Mark the team inactive instead.');
  return new Error(error.message || 'Something went wrong. Please try again.');
}

const unwrap = ({ data, error }) => {
  if (error) throw friendly(error);
  return data;
};

// Supabase returns at most 1000 rows per request, so page through everything.
async function selectAll(table, orderBy) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    let query = supabase.from(table).select('*');
    for (const column of orderBy) query = query.order(column);
    const page = unwrap(await query.range(from, from + PAGE - 1));
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

export async function fetchLeague() {
  const [settings, teams, players, fixtures, results, stats, transfers, news] = await Promise.all([
    supabase.from('league_settings').select('*').eq('id', 1).single().then(unwrap),
    selectAll('teams', ['name', 'id']),
    selectAll('players', ['name', 'id']),
    selectAll('fixtures', ['kickoff', 'id']),
    selectAll('results', ['fixture_id']),
    selectAll('player_match_stats', ['fixture_id', 'player_id']),
    selectAll('transfers', ['transfer_date', 'created_at', 'id']),
    selectAll('news', ['published_at', 'id']),
  ]);
  return { settings, teams, players, fixtures, results, stats, transfers: transfers.reverse(), news: news.reverse() };
}

// Row Level Security filters blocked updates/deletes down to zero rows without
// raising an error, so always ask for the affected rows and check them.
function expectRow(rows) {
  if (!rows?.length) throw new Error('Nothing was changed. The record may be gone, or your account lacks permission.');
  return rows[0];
}

export async function saveRow(table, values, id) {
  const query = id ? supabase.from(table).update(values).eq('id', id) : supabase.from(table).insert(values);
  return expectRow(unwrap(await query.select()));
}

export async function deleteRow(table, id) {
  expectRow(unwrap(await supabase.from(table).delete().eq('id', id).select()));
}

export const saveResult = async (args) => unwrap(await supabase.rpc('save_result', args));
export const clearResult = async (fixtureId) => unwrap(await supabase.rpc('clear_result', { p_fixture: fixtureId }));
export const recordTransfer = async (args) => unwrap(await supabase.rpc('record_transfer', args));
export const deleteTransfer = async (id) => unwrap(await supabase.rpc('delete_transfer', { p_id: id }));

const LOGO_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const LOGO_SIZE = 512;

/** Large pictures are scaled down in the browser; transparency is kept. */
async function shrinkImage(file) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('That file could not be read as an image.');
  });
  const scale = LOGO_SIZE / Math.max(bitmap.width, bitmap.height);
  if (scale >= 1) return file;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export async function uploadLogo(file) {
  if (!LOGO_TYPES[file.type]) throw new Error('Choose a PNG, JPG or WebP image.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose a picture smaller than 10 MB.');
  const image = await shrinkImage(file);
  if (image.size > 2 * 1024 * 1024) throw new Error('That logo is still over 2 MB. Try a simpler or smaller picture.');
  const path = `${crypto.randomUUID()}.${LOGO_TYPES[image.type]}`;
  unwrap(await supabase.storage.from('team-logos').upload(path, image, { contentType: image.type }));
  return supabase.storage.from('team-logos').getPublicUrl(path).data.publicUrl;
}

/** Best-effort removal of a logo that is no longer referenced. */
export async function removeLogo(publicUrl) {
  const path = publicUrl?.split('/team-logos/')[1];
  if (path) await supabase.storage.from('team-logos').remove([path]);
}

export const listUsers = async () => unwrap(await supabase.from('users').select('*').order('created_at'));

export async function manageUser(body) {
  const { data, error } = await supabase.functions.invoke('manage-users', { body });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(
      detail?.error ?? 'Could not reach the manage-users function. Check that it is deployed (see the README).',
    );
  }
  return data;
}
