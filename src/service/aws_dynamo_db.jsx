/**
 * AWS DynamoDB Chat Service
 * -------------------------
 * This service handles HTTP communication with AWS Lambda via API Gateway
 * to replace Firebase Realtime Database.
 * 
 * FLOW:
 * 1. The component (e.g., ChatAreaAWS) calls these functions.
 * 2. We use 'fetch' to send requests to your API Gateway.
 * 3. Your Lambda functions process the data and store it in DynamoDB.
 */

// Placeholder for your API Gateway URL. 
// You should add this to your .env.local as VITE_AWS_API_URL
const API_BASE_URL = import.meta.env.VITE_AWS_API_URL || "https://YOUR_API_ID.execute-api.YOUR_REGION.amazonaws.com/prod";

/**
 * Generate a consistent Room ID between two users.
 * Example: UserA and UserB will always result in "UserA_UserB" (sorted alphabetically).
 */
// export const generateRoomId = (uid1, uid2) => {
//     return [uid1, uid2].sort().join("#");
// };
export const generateRoomId = (uid1, uid2) => {
    return [uid1, uid2].sort().join("%23");
};
/**
 * Sends a chat message to AWS Lambda.
 * API Endpoint: POST /sendchatmessage
 */
export const sendChatMessageAWS = async (senderId, senderName, targetUserId, text) => {
    try {
        const roomId = generateRoomId(senderId, targetUserId);

        const payload = {
            roomId,
            senderId,
            senderName,
            text,
            timestamp: Date.now(),
            status: 'sent'
        };

        const response = await fetch(`${API_BASE_URL}/sendchatmessage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to send message via AWS');
        }

        return await response.json();
    } catch (error) {
        console.error("AWS Send Error:", error);
        throw error;
    }
};

/**
 * Fetches chat messages with cursor-based pagination.
 * API Endpoint: GET /getchatmessage?roomId=...&cursor=...
 * 
 * @param {string} roomId - The ID of the chat room.
 * @param {string|object} cursor - The pagination token (LastEvaluatedKey).
 */
export const getChatMessagesAWS = async (roomId, cursor = null) => {
    try {
        let url = `${API_BASE_URL}/get-message/userA%23userB`;

        if (cursor) {
            // If cursor is an object (DynamoDB LastEvaluatedKey), stringify and encode it
            const cursorParam = typeof cursor === 'object' ? JSON.stringify(cursor) : cursor;
            url += `?cursor=${encodeURIComponent(cursorParam)}`;
        }

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            throw new Error('Failed to fetch messages from AWS');
        }

        const data = await response.json();

        /**
         * Expected Response Structure:
         * {
         *   messages: [ { text: "...", senderId: "...", timestamp: 123, ... }, ... ],
         *   nextCursor: "..." or { ... } (lastEvaluatedKey)
         * }
         */
        return data;
    } catch (error) {
        console.error("AWS Fetch Error:", error);
        throw error;
    }
};
