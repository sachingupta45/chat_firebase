import firedb from './firebaseService';
import { supabase } from './supabaseService';
import { ref, set, get, update, onValue } from 'firebase/database';

/**
 * User Service - Hybrid approach
 * - User profiles stored in Supabase (profiles table)
 * - User presence/status stored in Firebase Realtime Database
 * - Chat messages stored in Firebase Realtime Database
 */

/**
 * Create a new user profile in Supabase
 * @param {string} uid - Supabase Auth User ID
 * @param {object} userData - User data (email, displayName, photoURL, etc.)
 */
export const createUserProfile = async (uid, userData) => {
    try {
        // Note: Supabase profile is created automatically by database trigger
        // We only need to create presence entry in Firebase for real-time status

        const presenceRef = ref(firedb, `presence/${uid}`);
        await set(presenceRef, {
            status: 'online',
            lastSeen: Date.now()
        });

        return { success: true };
    } catch (error) {
        console.error('Error creating user presence:', error);
        return { success: false, error };
    }
};

/**
 * Get a user profile by UID from Supabase
 * @param {string} uid - Supabase Auth User ID
 */
export const getUserProfile = async (uid) => {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', uid)
            .single();

        if (error) throw error;

        if (data) {
            firedb
            return {
                success: true,
                data: {
                    uid: data.id,
                    email: data.email,
                    displayName: data.full_name,
                    photoURL: null // No avatar in schema
                }
            };
        } else {
            return { success: false, error: 'User not found' };
        }
    } catch (error) {
        console.error('Error fetching user profile:', error);
        return { success: false, error };
    }
};

/**
 * Update user profile in Supabase
 * @param {string} uid - Supabase Auth User ID
 * @param {object} updates - Data to update
 */
export const updateUserProfile = async (uid, updates) => {
    try {
        const supabaseUpdates = {};

        if (updates.displayName) supabaseUpdates.full_name = updates.displayName;
        // Note: No timestamp or avatar columns in schema

        const { error } = await supabase
            .from('profiles')
            .update(supabaseUpdates)
            .eq('id', uid);

        if (error) throw error;
        return { success: true };
    } catch (error) {
        console.error('Error updating user profile:', error);
        return { success: false, error };
    }
};




/**
 * Get all registered users from Supabase only (for AllUsersPage)
 * Shows all users regardless of presence data
 * @returns {Promise} Array of users
 */
export const getAllUsersFromSupabase = async () => {
    try {
        // Get all profiles from Supabase
        const { data: profiles, error } = await supabase
            .from('profiles')
            .select('*');

        if (error) throw error;

        // // Get presence data from Firebase (optional)
        const presenceRef = ref(firedb, 'presence');
        const presenceSnapshot = await get(presenceRef);
        const presenceData = presenceSnapshot.exists() ? presenceSnapshot.val() : {};

        // Map all profiles, with default offline status if no presence
        const users = profiles.map(profile => ({
            uid: profile.id,
            email: profile.email,
            displayName: profile.full_name || profile.email.split('@')[0],
            photoURL: null,
            // status: 'offline',
            // lastSeen: Date.now()
            status: presenceData[profile.id]?.status || 'offline',
            lastSeen: presenceData[profile.id]?.lastSeen || Date.now()
        }));

        console.log('All users from Supabase:', users);
        return users;
    } catch (error) {
        console.error('Error fetching all users from Supabase:', error);
        return [];
    }
};

/**
 * Listen to all users in real-time (Supabase profiles + Firebase presence)
 * @param {function} callback - Callback function to handle users data
 */
export const listenToUsers = (callback) => {
    let profiles = [];

    // Subscribe to Supabase profiles changes using v2 API
    const channel = supabase
        .channel('profiles-changes')
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'profiles'
            },
            async (payload) => {
                console.log('Profiles change detected:', payload);
                // Refresh all users when any profile changes
                const users = await getAllUsersFromSupabase();
                callback(users);
            }
        )
        .subscribe();

    // Initial load
    getAllUsersFromSupabase().then(users => {
        callback(users);
    });

    // Listen to Firebase presence changes
    const presenceRef = ref(firedb, 'presence');
    const presenceUnsubscribe = onValue(presenceRef, async (snapshot) => {
        // When presence changes, merge with profiles
        const users = await getAllUsersFromSupabase();
        callback(users);
    });

    // Return cleanup function
    return () => {
        supabase.removeChannel(channel);
        presenceUnsubscribe();
    };
};

/**
 * Update user presence (online/offline status) in Firebase
 * @param {string} uid - User ID
 * @param {string} status - 'online' or 'offline'
 */
export const updateUserPresence = async (uid, status) => {
    try {
        const presenceRef = ref(firedb, `presence/${uid}`);
        await update(presenceRef, {
            status,
            lastSeen: Date.now()
        });
        return { success: true };
    } catch (error) {
        console.error('Error updating user presence:', error);
        return { success: false, error };
    }
};

/**
 * Listen to a specific user's presence from Firebase
 * @param {string} uid - User ID
 * @param {function} callback - Callback function
 */
export const listenToUserPresence = (uid, callback) => {
    const presenceRef = ref(firedb, `presence/${uid}`);

    return onValue(presenceRef, (snapshot) => {
        if (snapshot.exists()) {
            callback(snapshot.val());
        } else {
            callback({ status: 'offline', lastSeen: Date.now() });
        }
    });
};

/**
 * Get user with presence data
 * @param {string} uid - User ID
 */
export const getUserWithPresence = async (uid) => {
    try {
        // Get profile from Supabase
        const profileResult = await getUserProfile(uid);
        if (!profileResult.success) {
            return { success: false, error: 'User not found' };
        }

        // Get presence from Firebase
        const presenceRef = ref(firedb, `presence/${uid}`);
        const presenceSnapshot = await get(presenceRef);
        const presence = presenceSnapshot.exists()
            ? presenceSnapshot.val()
            : { status: 'offline', lastSeen: Date.now() };

        return {
            success: true,
            data: {
                ...profileResult.data,
                status: presence.status,
                lastSeen: presence.lastSeen
            }
        };
    } catch (error) {
        console.error('Error fetching user with presence:', error);
        return { success: false, error };
    }
};
