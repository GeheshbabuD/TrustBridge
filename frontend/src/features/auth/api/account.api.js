import { api } from '@/lib/api/client'
import { unwrap } from '@/lib/api/http'

export const updateProfile = async (changes) => unwrap(await api.patch('/users/me', changes)).user

export const changePassword = async ({ currentPassword, newPassword }) =>
  unwrap(await api.post('/users/me/password', { currentPassword, newPassword }))

export const deactivateAccount = async ({ currentPassword }) =>
  unwrap(await api.post('/users/me/deactivate', { currentPassword, confirmation: 'DEACTIVATE' }))
