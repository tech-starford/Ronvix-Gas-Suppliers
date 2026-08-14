import pool from '../config/db.js';

export const subscribe = async (req, res) => {
    const { email } = req.body;
    try {
        // Check if already subscribed
        const existing = await pool.query(
            'SELECT id FROM newsletter_subscribers WHERE email = $1',
            [email]
        );
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Email already subscribed' });
        }
        // Insert new subscriber
        await pool.query(
            'INSERT INTO newsletter_subscribers (email) VALUES ($1)',
            [email]
        );
        res.status(201).json({ message: 'Subscribed successfully' });
    } catch (error) {
        console.error('Newsletter subscribe error:', error);
        res.status(500).json({ error: 'Subscription failed' });
    }
};