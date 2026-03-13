document.addEventListener('DOMContentLoaded', () => {
    const apiKeyInput = document.getElementById('apiKey');
    const emailContentInput = document.getElementById('emailContent');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const btnText = document.querySelector('.btn-text');
    const btnIcon = document.querySelector('.fa-wand-magic-sparkles');
    const loader = document.querySelector('.loader');
    
    const resultsSection = document.getElementById('resultsSection');
    const statusCard = document.getElementById('statusCard');
    const statusIcon = document.getElementById('statusIcon');
    const statusTitle = document.getElementById('statusTitle');
    const statusDescription = document.getElementById('statusDescription');
    const markdownOutput = document.getElementById('markdownOutput');

    // Load saved API key if exists
    const savedKey = localStorage.getItem('geminiApiKey');
    if (savedKey) {
        apiKeyInput.value = savedKey;
    }

    // Save key on change
    apiKeyInput.addEventListener('change', (e) => {
        localStorage.setItem('geminiApiKey', e.target.value.trim());
    });

    analyzeBtn.addEventListener('click', async () => {
        const apiKey = apiKeyInput.value.trim();
        const emailContent = emailContentInput.value.trim();

        if (!apiKey) {
            alert('Please enter your Gemini API Key.');
            apiKeyInput.focus();
            return;
        }

        if (!emailContent) {
            alert('Please paste the email content to analyze.');
            emailContentInput.focus();
            return;
        }

        // Set Loading State
        analyzeBtn.disabled = true;
        btnText.classList.add('hidden');
        btnIcon.classList.add('hidden');
        loader.classList.remove('hidden');
        resultsSection.classList.add('hidden');

        try {
            const analysisStr = await analyzeWithGemini(apiKey, emailContent);
            displayResults(analysisStr);
        } catch (error) {
            console.error(error);
            showErrorCard(error.message || 'An error occurred during analysis.');
        } finally {
            // Restore Button State
            analyzeBtn.disabled = false;
            btnText.classList.remove('hidden');
            btnIcon.classList.remove('hidden');
            loader.classList.add('hidden');
            resultsSection.classList.remove('hidden');
        }
    });

    async function analyzeWithGemini(apiKey, emailText) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
        
        const systemInstruction = `You are a cybersecurity expert specializing in phishing, malware, scam, and social engineering detection.
Analyze the following email content.
You must return your response in the following strict format:

STATUS: [SAFE | SUSPICIOUS | MALICIOUS - choose exactly one]
SHORT_REASON: [A one-sentence concise explanation of the verdict]

### Detailed Analysis
[Provide a markdown-formatted analysis detailing:]
- Phishing indicators (urgent language, spoofed domains, generic greetings, etc.)
- Malware/Attachment risks (if mentioned)
- Scam/Fraud indicators (requests for money, gift cards, passwords)
- Suspicious links or tone

Keep the detailed analysis actionable and clear.`;

        const requestBody = {
            contents: [
                {
                    role: "user",
                    parts: [
                        { text: systemInstruction + "\n\nEMAIL CONTENT TO ANALYZE:\n" + emailText }
                    ]
                }
            ],
            generationConfig: {
                temperature: 0.1, // Keep it deterministic
            }
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`API Error: ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();
        
        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            return data.candidates[0].content.parts[0].text;
        } else {
            throw new Error("Unexpected response structure from Gemini API.");
        }
    }

    function displayResults(resultText) {
        // Parse the custom format
        const statusMatch = resultText.match(/STATUS:\s*(SAFE|SUSPICIOUS|MALICIOUS)/i);
        const reasonMatch = resultText.match(/SHORT_REASON:\s*(.+)/i);
        
        let status = 'UNKNOWN';
        let reason = 'Unable to determine a short reason.';
        let detailedMarkdown = resultText;

        if (statusMatch) {
            status = statusMatch[1].toUpperCase();
        }
        
        if (reasonMatch) {
            reason = reasonMatch[1].trim();
        }

        // Extract the rest for detailed analysis (remove STATUS and SHORT_REASON lines)
        detailedMarkdown = resultText.replace(/STATUS:.*\n/i, '').replace(/SHORT_REASON:.*\n/i, '').trim();

        // Update Status Card
        statusCard.className = 'status-card'; // reset classes
        statusIcon.innerHTML = ''; // reset icon

        if (status === 'SAFE') {
            statusCard.classList.add('safe');
            statusIcon.innerHTML = '<i class="fa-solid fa-check"></i>';
            statusTitle.textContent = 'Looks Safe';
            statusTitle.style.color = 'var(--safe)';
        } else if (status === 'SUSPICIOUS') {
            statusCard.classList.add('warning');
            statusIcon.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
            statusTitle.textContent = 'Suspicious Activity Detected';
            statusTitle.style.color = 'var(--warning)';
        } else if (status === 'MALICIOUS') {
            statusCard.classList.add('danger');
            statusIcon.innerHTML = '<i class="fa-solid fa-skull-crossbones"></i>';
            statusTitle.textContent = 'Malicious Content Detected!';
            statusTitle.style.color = 'var(--danger)';
        } else {
            statusCard.className = 'status-card';
            statusIcon.innerHTML = '<i class="fa-solid fa-circle-question"></i>';
            statusTitle.textContent = 'Unknown Verdict';
            statusTitle.style.color = 'var(--text-main)';
        }

        statusDescription.textContent = reason;

        // Render Markdown safely
        const rawHtml = marked.parse(detailedMarkdown);
        const cleanHtml = DOMPurify.sanitize(rawHtml);
        markdownOutput.innerHTML = cleanHtml;
    }

    function showErrorCard(errorMessage) {
        statusCard.className = 'status-card danger';
        statusIcon.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i>';
        statusTitle.textContent = 'Analysis Failed';
        statusTitle.style.color = 'var(--danger)';
        statusDescription.textContent = errorMessage;
        markdownOutput.innerHTML = '<p>Please check your API key and connection, then try again.</p>';
    }
});
