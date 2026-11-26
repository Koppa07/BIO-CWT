const pool = require('../config/db');

exports.getConsultaionRequests = async (req, res) => {
  try {
    const result = await pool.query(
            `SELECT
                consultation_requests.*,
                customers.name,
                customers.phone
             FROM consultation_requests
             JOIN customers
                ON customers.id = consultation_requests.customer_id
             ORDER BY consultation_requests.created_at DESC`
        );

    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createConsultaionRequest = async (req, res) => {
  const { name, phone, question } = req.body;
  if (
        typeof name !== 'string' ||
        typeof phone !== 'string' ||
        typeof question !== 'string' ||
        !name.trim() ||
        !phone.trim() ||
        !question.trim()
    ) {
        return res.status(400).json({
            error: 'Name, phone and question are required'
        });
    }

    try {
        const result = await pool.query(
            `WITH customer AS (
                INSERT INTO customers (name, phone)
                VALUES ($1, $2)
                ON CONFLICT (phone)
                DO UPDATE SET name = EXCLUDED.name
                RETURNING id
            )
            INSERT INTO consultation_requests (customer_id, question)
            SELECT id, $3
            FROM customer
            RETURNING *`,
            [name.trim(), phone.trim(), question.trim()]
        );

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Failed to create consultation request'
        });
    }
};

exports.updateConsultaionRequest = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (
        !['new', 'in_progress', 'completed'].includes(status)
    ) {
        return res.status(400).json({
            error: 'Status must be new, in_progress or completed'
        });
    }

    try {
        const result = await pool.query(
            `UPDATE consultation_requests
             SET status = $1
             WHERE id = $2
             RETURNING *`,
            [status, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Consultation request not found'
            });
        }

        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Failed to update consultation request'
        });
    }
};