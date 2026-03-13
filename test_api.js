async function test() {
    const apiKey = 'fake_key';
    const emailText = 'test email';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const systemInstruction = 'You are a cybersecurity expert...';
    const requestBody = {
        contents: [
            {
                role: "user",
                parts: [
                    { text: systemInstruction + "\n\nEMAIL CONTENT:\n" + emailText }
                ]
            }
        ]
    };

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        if (!response.ok) {
            const errorData = await response.json();
            console.log('Error Data:', errorData);
        } else {
            const data = await response.json();
            console.log('Success:', data);
        }
    } catch (err) {
        console.error('Catch Error:', err.message);
    }
}
test();
