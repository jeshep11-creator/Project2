// Cloudflare Pages Functions: API Route for Tasks CRUD

export async function onRequest(context) {
    const { request, env } = context;
    const db = env.DB; // D1 SQL database binding
    
    if (!db) {
        return new Response(JSON.stringify({ error: "Database binding 'DB' not found. Ensure D1 is bound in wrangler.toml." }), { 
            status: 500,
            headers: { "Content-Type": "application/json; charset=utf-8" } 
        });
    }
    
    const url = new URL(request.url);
    const method = request.method;
    
    // Set headers for JSON responses
    const headers = {
        "Content-Type": "application/json; charset=utf-8"
    };
    
    try {
        // GET Request: Retrieve all tasks from D1 SQL database
        if (method === "GET") {
            const { results } = await db.prepare("SELECT * FROM tasks").all();
            return new Response(JSON.stringify(results), { headers });
        }
        
        // POST Request: Create a new task in D1
        if (method === "POST") {
            const task = await request.json();
            if (!task.id || !task.title || !task.assignee || !task.deadline || !task.status) {
                return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400, headers });
            }
            
            await db.prepare(
                "INSERT INTO tasks (id, title, desc, assignee, createdDate, deadline, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
            ).bind(
                task.id,
                task.title,
                task.desc || "",
                task.assignee,
                task.createdDate,
                task.deadline,
                task.status
            ).run();
            
            return new Response(JSON.stringify({ success: true, task }), { status: 201, headers });
        }
        
        // PUT Request: Update a task's fields or status in D1
        if (method === "PUT") {
            const task = await request.json();
            if (!task.id || !task.title || !task.assignee || !task.deadline || !task.status) {
                return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400, headers });
            }
            
            await db.prepare(
                "UPDATE tasks SET title = ?, desc = ?, assignee = ?, deadline = ?, status = ? WHERE id = ?"
            ).bind(
                task.title,
                task.desc || "",
                task.assignee,
                task.deadline,
                task.status,
                task.id
            ).run();
            
            return new Response(JSON.stringify({ success: true, task }), { headers });
        }
        
        // DELETE Request: Delete a task from D1
        if (method === "DELETE") {
            const body = await request.json();
            const id = body.id;
            if (!id) {
                return new Response(JSON.stringify({ error: "Missing task id" }), { status: 400, headers });
            }
            
            await db.prepare("DELETE FROM tasks WHERE id = ?").bind(id).run();
            return new Response(JSON.stringify({ success: true, id }), { headers });
        }
        
        // Method Not Allowed
        return new Response(JSON.stringify({ error: `Method ${method} not allowed` }), { status: 405, headers });
    } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), { status: 500, headers });
    }
}
