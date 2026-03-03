// 전역 변수: 현재 섹션 및 페이지 상태 관리
let currentSection = 1; // 현재 활성화된 섹션 번호
const totalSections = 5; // 전체 섹션 수 (치매 질문은 팝업으로)
let currentPage = {}; // 각 섹션별 현재 페이지 번호
let originalAnswers = {}; // 모달 열 때 원래 답변 상태 저장 (복원용)
let lastResultsForKakao = null; // 카카오톡 상담 시 전달할 점수/등급

// 각 섹션별 질문 수
const sectionQuestionCounts = {
    1: 12, // 신체기능: q1~q12
    2: 7,  // 인지기능: q13~q19
    3: 14, // 행동변화: q20~q33
    4: 9,  // 간호처치: q34~q42
    5: 10  // 재활: q43~q52
};

// 섹션별 페이지당 질문 개수 반환 : 신체기능영역과 재활영역이 3문항씩 보여지도록 했던 것을 모든 영역이 한 페이지에 전부 보여지도록 수정
function getQuestionsPerPage(sectionNum) {
    const fullPageSections = [1, 2, 3, 4, 5]; // 한 페이지에 전부 표시할 섹션 번호
    if (fullPageSections.includes(sectionNum)) {
        return 999;
    }
    return 3;
}

//아래의 것은 신체기능영역과 재활영역이 3문항씩 보여지도록 했던 원본임. 이를 모든 영역이 한 페이지에 전부 보여지도록 위의 코드로 수정함
//function getQuestionsPerPage(sectionNum) {
//    if (sectionNum === 2 || sectionNum === 3 || sectionNum === 4) {
//        return 999; // 인지기능, 행동변화, 간호처치는 한 페이지에 모두 표시
//    }
//    return 3; // 나머지(신체기능, 재활)는 3개씩
//}


// 섹션 전환: 지정된 섹션으로 이동
function showSection(sectionNum, skipScrollToHeader) {
    if (sectionNum < 1 || sectionNum > totalSections) return;
    
    // 모든 섹션 및 네비게이션 비활성화
    document.querySelectorAll('.section-content').forEach(section => {
        section.classList.remove('active');
    });
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // 선택된 섹션 및 네비게이션 활성화
    const targetSection = document.getElementById(`section${sectionNum}`);
    const targetNavItem = document.querySelector(`[data-section="${sectionNum}"]`);
    if (targetSection) targetSection.classList.add('active');
    if (targetNavItem) targetNavItem.classList.add('active');
    
    currentSection = sectionNum;
    updateSectionTitle(sectionNum); // 제목/부제목 업데이트
    
    // 현재 섹션의 저장된 페이지로 이동 (없으면 1페이지)
    if (!currentPage[sectionNum]) currentPage[sectionNum] = 1;
    showPage(currentPage[sectionNum]);
    
    updateButtons(); // 버튼 상태 업데이트
    updateProgressBars(); // 진행률 바 업데이트
    
    // 모든 섹션 전환 시 페이지 맨 위에서 시작 (skipScrollToHeader=true면 생략, 미답변 문항으로 스크롤할 때 사용)
    if (!skipScrollToHeader) {
        setTimeout(() => {
            const headerWrapper = document.querySelector('.header-wrapper');
            if (headerWrapper) {
                headerWrapper.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'nearest' });
            }
        }, 100);
    }
}

// 섹션 제목 및 부제목 업데이트
function updateSectionTitle(sectionNum) {
    const titles = {
        1: { title: '신체기능', subtitle: '일상적인 생활의 유지가 얼마나 가능한지를 확인합니다' },
        2: { title: '인지기능', subtitle: '기억력이나 판단력 등의 상황을 확인합니다' },
        3: { title: '행동변화', subtitle: '감정 조절과 행동 관리가 얼마나 잘 이루어지는지를 확인합니다' },
        4: { title: '간호처치', subtitle: '필요한 간호 및 의료적 처치가 얼마나 요구되는지를 확인합니다' },
        5: { title: '재활', subtitle: '신체 기능 회복과 재활 치료가 필요한지를 확인합니다' }
    };
    
    document.getElementById('sectionTitle').textContent = titles[sectionNum].title;
    document.getElementById('sectionSubtitle').textContent = titles[sectionNum].subtitle;
}

// 답변 선택 시 버튼 스타일 업데이트 및 다음 질문으로 이동
function updateButtonStyle(input) {
    // 체크박스 질문인 경우
    if (input.type === 'checkbox' && input.closest('.checkbox-question')) {
        const questionItem = input.closest('.question-item');
        if (input.checked) {
            questionItem.style.background = '#e7f3ff';
            questionItem.style.borderColor = '#007bff';
        } else {
            questionItem.style.background = 'white';
            questionItem.style.borderColor = '#e9ecef';
        }
        
        // 섹션 번호 확인하여 handleSymptomSelection 호출
        const section = questionItem.closest('.section-content');
        if (section) {
            const sectionNum = parseInt(section.id.replace('section', ''));
            if (sectionNum === 2 || sectionNum === 3 || sectionNum === 4) {
                handleSymptomSelection(sectionNum, input);
                // 체크 시 선택 항목이 화면 최상단에서 40px 아래에 오도록 스크롤
                if (input.checked) {
                    setTimeout(() => scrollToElementNearTop(questionItem, 40), 150);
                }
            }
        }
        
        updateProgressBars(); // 진행률 바 업데이트
        return; // 체크박스 질문은 자동 이동하지 않음
    }
    
    // 라디오 버튼 질문인 경우
    const label = input.closest('.answer-btn');
    const allLabels = label.parentElement.querySelectorAll('.answer-btn');
    
    // 같은 질문의 다른 버튼들 선택 해제
    allLabels.forEach(lbl => lbl.classList.remove('selected'));
    
    if (input.checked) {
        label.classList.add('selected');
        updateProgressBars(); // 진행률 바 업데이트
        
        // 신체기능(섹션 1) 또는 재활(섹션 5)에서 답변 선택 시 다음 문항으로 자동 스크롤
        const questionItem = input.closest('.question-item');
        const section = questionItem.closest('.section-content');
        if (section) {
            const sectionNum = parseInt(section.id.replace('section', ''));
            
            if (sectionNum === 1) {
                // 신체기능: 현재 페이지 내 첫 미응답으로 이동, 모두 답했으면 다음 페이지
                const currentPageNum = parseInt(questionItem.getAttribute('data-page')) || 1;
                const selector = '.question-item:not(.checkbox-question):not(.no-symptom-item)';
                const pageQuestions = Array.from(section.querySelectorAll(selector))
                    .filter(q => parseInt(q.getAttribute('data-page')) === currentPageNum);
                const firstUnansweredOnPage = pageQuestions.find(q => !q.querySelector('input[type="radio"]:checked'));
                if (firstUnansweredOnPage) {
                    const currentIdx = pageQuestions.indexOf(questionItem);
                    const unansweredIdx = pageQuestions.indexOf(firstUnansweredOnPage);
                    const isGoingBack = unansweredIdx < currentIdx; // 상위 번호(이전 질문)를 건너뛴 경우만 토스트
                    setTimeout(() => {
                        scrollToQuestionCenter(firstUnansweredOnPage);
                        if (isGoingBack) showUnansweredMessage(firstUnansweredOnPage, false);
                    }, 200);
                } else {
                    setTimeout(() => nextPage(true), 300);
                }
            } else if (sectionNum === 5) {
                // 재활: 전체(신체기능+재활) 중 가장 앞 미응답으로 이동, 없으면 하단으로
                const firstUnanswered = getFirstUnansweredInAllSections();
                if (firstUnanswered) {
                    const targetSection = firstUnanswered.sectionNum;
                    const targetPage = parseInt(firstUnanswered.question.getAttribute('data-page')) || 1;
                    const needSectionSwitch = (targetSection !== currentSection);
                    const needPageSwitch = (targetSection === currentSection && targetPage !== (currentPage[currentSection] || 1));
                    // 다른 섹션(신체기능)으로 갈 때는 항상 토스트, 같은 섹션(재활) 내에서는 상위 문항 건너뛴 경우만 토스트
                    const selector = '.question-item:not(.checkbox-question):not(.no-symptom-item)';
                    const sameSectionQuestions = section ? Array.from(section.querySelectorAll(selector)) : [];
                    const currentIdx = sameSectionQuestions.indexOf(questionItem);
                    const unansweredIdx = (targetSection === currentSection)
                        ? sameSectionQuestions.indexOf(firstUnanswered.question) : -1;
                    const isGoingBack = needSectionSwitch || (unansweredIdx >= 0 && unansweredIdx < currentIdx);
                    if (needSectionSwitch) {
                        currentPage[targetSection] = targetPage;
                        showSection(targetSection, true);
                    } else if (needPageSwitch) {
                        showPage(targetPage);
                    }
                    setTimeout(() => {
                        scrollToQuestionCenter(firstUnanswered.question);
                        if (isGoingBack) showUnansweredMessage(firstUnanswered.question, true);
                    }, needSectionSwitch ? 350 : 200);
                } else {
                    setTimeout(() => scrollToBottomActions(), 200);
                }
            }
        }
    }
}

// 증상 선택/해제 시 "해당하는 증상이 없다" 체크박스 처리
function handleSymptomSelection(sectionNum, input) {
    if (!input) return;
    
    const section = document.getElementById(`section${sectionNum}`);
    if (!section) return;
    
    const noSymptomCheckbox = document.getElementById(`no-symptom-${sectionNum}`);
    if (!noSymptomCheckbox) return;
    
    // 해당 섹션의 모든 체크박스 질문 확인
    const allCheckboxes = section.querySelectorAll('.checkbox-question input[type="checkbox"]');
    const checkedCount = Array.from(allCheckboxes).filter(cb => cb.checked).length;
    
    if (checkedCount > 0) {
        // 하나라도 선택되어 있으면 "해당하는 증상이 없다" 해제
        if (noSymptomCheckbox.checked) {
            noSymptomCheckbox.checked = false;
            updateButtonStyle(noSymptomCheckbox);
        }
    } else {
        // 아무것도 선택되지 않았으면 "해당하는 증상이 없다" 자동 선택
        if (!noSymptomCheckbox.checked) {
            noSymptomCheckbox.checked = true;
            updateButtonStyle(noSymptomCheckbox);
        }
    }
}

// "해당하는 증상이 없다" 선택 시 해당 섹션의 모든 증상 선택 해제
function handleNoSymptomSelection(sectionNum, checkbox) {
    if (!checkbox) return;
    
    const section = document.getElementById(`section${sectionNum}`);
    if (!section) return;
    
    if (checkbox.checked) {
        // "해당하는 증상이 없다"를 선택한 경우, 해당 섹션의 모든 체크박스 질문 해제
        const allSymptomInputs = section.querySelectorAll('.checkbox-question input[type="checkbox"]:checked');
        allSymptomInputs.forEach(input => {
            input.checked = false;
            updateButtonStyle(input);
        });
        // 체크 시 선택 항목이 화면 최상단에서 40px 아래에 오도록 스크롤
        const noSymptomItem = checkbox.closest('.question-item');
        if (noSymptomItem) {
            setTimeout(() => scrollToElementNearTop(noSymptomItem, 40), 150);
        }
    }
    
    updateButtonStyle(checkbox);
    updateProgressBars();
}

// 각 섹션의 진행률 바 업데이트 (답변 완료율 계산)
function updateProgressBars() {
    for (let sectionNum = 1; sectionNum <= totalSections; sectionNum++) {
        const section = document.getElementById(`section${sectionNum}`);
        if (!section) continue;
        
        // 해당 섹션의 답변된 질문 수 계산
        const questions = section.querySelectorAll('.question-item');
        let answeredCount = 0;
        questions.forEach(question => {
            // 체크박스 질문인 경우 (섹션 2, 3, 4)
            if (question.classList.contains('checkbox-question')) {
                // 체크박스 질문은 체크 여부와 관계없이 항상 답변된 것으로 간주 (선택 사항이므로)
                answeredCount++;
            } else {
                // 라디오 버튼 질문인 경우 (섹션 1, 5)
                if (question.querySelectorAll('input[type="radio"]:checked').length > 0) {
                    answeredCount++;
                }
            }
        });
        
        // 진행률 계산 및 표시
        const totalQuestions = sectionQuestionCounts[sectionNum];
        const progress = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;
        
        const navItem = document.querySelector(`[data-section="${sectionNum}"]`);
        if (navItem) {
            const progressBar = navItem.querySelector('.nav-progress');
            const percentageText = navItem.querySelector('.nav-percentage');
            if (progressBar) progressBar.style.width = `${progress}%`;
            if (percentageText) percentageText.textContent = `${Math.round(progress)}%`;
        }
    }
}

// 질문을 페이지로 그룹화 (data-page 속성 부여)
function initializePages() {
    document.querySelectorAll('.section-content').forEach(section => {
        const sectionNum = parseInt(section.id.replace('section', ''));
        const questionsPerPage = getQuestionsPerPage(sectionNum);
        const questions = section.querySelectorAll('.question-item');
        questions.forEach((question, index) => {
            const pageNum = Math.floor(index / questionsPerPage) + 1;
            question.setAttribute('data-page', pageNum);
            question.classList.add('question-page');
        });
    });
}

// 지정된 페이지의 질문만 표시
function showPage(pageNum) {
    const activeSection = document.querySelector('.section-content.active');
    if (!activeSection) return;
    
    const allQuestions = activeSection.querySelectorAll('.question-item');
    allQuestions.forEach(question => {
        question.style.display = 'none'; // 모든 질문 숨기기
    });
    
    // 현재 페이지의 질문만 표시
    allQuestions.forEach(question => {
        if (parseInt(question.getAttribute('data-page')) === pageNum) {
            question.style.display = 'block';
        }
    });
    
    currentPage[currentSection] = pageNum;
    updatePageButtons(); // 버튼 상태 업데이트
}

// 페이지 버튼 업데이트
function updatePageButtons() {
    const activeSection = document.querySelector('.section-content.active');
    if (!activeSection) return;
    
    const sectionNum = parseInt(activeSection.id.replace('section', ''));
    const questionsPerPage = getQuestionsPerPage(sectionNum);
    const allQuestions = activeSection.querySelectorAll('.question-item');
    const totalPages = Math.ceil(allQuestions.length / questionsPerPage);
    const currentPageNum = currentPage[currentSection] || 1;
    
    const prevBtn = document.querySelector('.btn-prev');
    const nextBtn = document.querySelector('.btn-next');
    const submitBtn = document.querySelector('.btn-submit');
    
    // 이전 버튼
    if (currentPageNum === 1) {
        if (currentSection === 1) {
            // 첫 번째 섹션의 첫 페이지: 새로고침 버튼
            prevBtn.style.display = 'block';
            prevBtn.textContent = '새로고침';
            prevBtn.onclick = resetAllAnswers;
        } else {
            // 다른 섹션의 첫 페이지: 이전으로 버튼
            prevBtn.style.display = 'block';
            prevBtn.textContent = '이전으로';
            prevBtn.onclick = prevPage;
        }
    } else {
        // 같은 섹션 내 다른 페이지: 이전으로 버튼
        prevBtn.style.display = 'block';
        prevBtn.textContent = '이전으로';
        prevBtn.onclick = prevPage;
    }
    
    // 다음/제출 버튼
    if (currentPageNum === totalPages) {
        if (currentSection === totalSections) {
            // 재활(5) 마지막 페이지: 다음으로 → 치매 팝업 후 결과보기
            nextBtn.style.display = 'block';
            nextBtn.textContent = '다음으로';
            submitBtn.style.display = 'none';
        } else {
            // 다른 섹션의 마지막 페이지: 다음으로 버튼
            nextBtn.style.display = 'block';
            nextBtn.textContent = '다음으로';
            submitBtn.style.display = 'none';
        }
    } else {
        // 같은 섹션 내 다른 페이지: 다음으로 버튼
        nextBtn.style.display = 'block';
        nextBtn.textContent = '다음으로';
        submitBtn.style.display = 'none';
    }
}

// 현재 섹션의 미답변 문항 확인 (선택 안한 첫 질문으로 이동)
function checkUnansweredQuestions(sectionNum) {
    // 인지기능, 행동변화, 간호처치 섹션은 체크박스 질문만 있으므로 미답변 체크하지 않음
    if (sectionNum === 2 || sectionNum === 3 || sectionNum === 4) {
        return null;
    }
    
    const section = document.getElementById(`section${sectionNum}`);
    if (!section) return null;
    
    const questions = section.querySelectorAll('.question-item');
    for (let question of questions) {
        if (question.classList.contains('checkbox-question')) continue;
        if (!question.querySelector('input[type="radio"]:checked')) {
            return question;
        }
    }
    return null;
}

// 전체(1~5섹션) 중 첫 미응답 문항 반환. { question, sectionNum } 또는 null
function getFirstUnansweredInAllSections() {
    for (let s = 1; s <= 5; s++) {
        if (s === 2 || s === 3 || s === 4) continue;
        const q = checkUnansweredQuestions(s);
        if (q) return { question: q, sectionNum: s };
    }
    return null;
}

// 섹션명 매핑
const SECTION_NAMES = { 1: '신체기능', 2: '인지기능', 3: '행동변화', 4: '간호처치', 5: '재활' };

// 미답변 문항의 섹션명과 번호 반환
function getUnansweredInfo(unansweredQuestion) {
    if (!unansweredQuestion) return { sectionName: '', questionNum: 0 };
    const section = unansweredQuestion.closest('.section-content');
    const sectionNum = section ? parseInt(section.id.replace('section', '')) : 0;
    const sectionName = SECTION_NAMES[sectionNum] || '';
    const selector = '.question-item:not(.checkbox-question):not(.no-symptom-item)';
    const radioQuestions = section ? Array.from(section.querySelectorAll(selector)) : [];
    const idx = radioQuestions.indexOf(unansweredQuestion);
    const questionNum = idx >= 0 ? idx + 1 : 0;
    return { sectionName, questionNum };
}

// 미답변 문항 메시지 표시 (토스트 팝업, 잠시 후 자동 사라짐)
// fromSectionSwitch: true면 재활→신체기능 등 섹션 전환 시(scrollToQuestion), false면 같은 섹션 내(nextPage, scrollToElementNearTop)
function showUnansweredMessage(unansweredQuestion, fromSectionSwitch) {
    const existingOverlay = document.querySelector('.unanswered-toast-overlay');
    if (existingOverlay) existingOverlay.remove();

    const { sectionName, questionNum } = getUnansweredInfo(unansweredQuestion);
    const messageText = sectionName && questionNum
        ? `${sectionName}에서 ${questionNum}번의 질문을 답하지 않았습니다.<br>해당 질의로 돌아갑니다.`
        : '선택되지 않은 문항이 있습니다.';

    const overlay = document.createElement('div');
    overlay.className = 'unanswered-toast-overlay';
    overlay.innerHTML = `<div class="unanswered-toast-box">${messageText}</div>`;
    document.body.appendChild(overlay);

    if (unansweredQuestion) {
        const scrollDelay = fromSectionSwitch ? 350 : 250;
        setTimeout(() => scrollToElementNearTop(unansweredQuestion, 80), scrollDelay);
    }

    setTimeout(() => {
        if (overlay && overlay.parentNode) {
            overlay.classList.add('unanswered-toast-fadeout');
            setTimeout(() => overlay.parentNode && overlay.remove(), 400);
        }
    }, 2500);
}

// 다음 페이지
function nextPage(skipCheck) {
    const activeSection = document.querySelector('.section-content.active');
    if (!activeSection) return;
    
    const sectionNum = parseInt(activeSection.id.replace('section', ''));
    
    // skipCheck가 true가 아니면 현재 섹션의 미답변 문항 확인
    if (!skipCheck) {
        const unansweredQuestion = checkUnansweredQuestions(sectionNum);
        if (unansweredQuestion) {
            const questionPage = parseInt(unansweredQuestion.getAttribute('data-page')) || 1;
            const currentPageNum = currentPage[sectionNum] || 1;
            currentPage[sectionNum] = questionPage;
            // 다른 페이지일 때만 showPage 호출 (레이아웃 리셋으로 스크롤 꼬임 방지)
            if (questionPage !== currentPageNum) {
                showPage(questionPage);
            }
            setTimeout(() => {
                showUnansweredMessage(unansweredQuestion, false);
            }, 250);
            return; // 미답변 문항이 있으면 이동하지 않음
        }
    }
    
    const questionsPerPage = getQuestionsPerPage(sectionNum);
    const allQuestions = activeSection.querySelectorAll('.question-item');
    const totalPages = Math.ceil(allQuestions.length / questionsPerPage);
    const currentPageNum = currentPage[currentSection] || 1;
    
    if (currentPageNum < totalPages) {
        showPage(currentPageNum + 1);
    } else if (currentSection < totalSections) {
        showSection(currentSection + 1);
    } else if (currentSection === 5) {
        // 재활 완료 → 전체(1~5) 중 첫 미응답 문항 확인 후, 있으면 이동, 없으면 치매 팝업
        const first = getFirstUnansweredInAllSections();
        if (first) {
            const questionPage = parseInt(first.question.getAttribute('data-page')) || 1;
            currentPage[first.sectionNum] = questionPage;
            showSection(first.sectionNum, true); // 스크롤은 showUnansweredMessage에서
            setTimeout(() => {
                showUnansweredMessage(first.question, true);
            }, 350);
        } else {
            showDementiaModal();
        }
    }
}

// 이전 페이지
function prevPage() {
    const activeSection = document.querySelector('.section-content.active');
    if (!activeSection) return;
    
    const currentPageNum = currentPage[currentSection] || 1;
    
    if (currentPageNum > 1) {
        showPage(currentPageNum - 1);
    } else if (currentSection > 1) {
        showSection(currentSection - 1);
    }
}

// 이전/다음 버튼 업데이트
function updateButtons() {
    updatePageButtons();
}

// 다음 섹션
function nextSection() {
    nextPage();
}

// 이전 섹션
function prevSection() {
    prevPage();
}

// ==================== 계산 로직 ====================

// 폼에서 모든 답변 수집 (a01~a12, b01~b07, c01~c14, d01~d09, e01~e10)
function collectAnswers() {
    const answers = {};
    
    // a01~a12: 신체기능 (q1~q12)
    for (let i = 1; i <= 12; i++) {
        const selected = document.querySelector(`input[name="q${i}"]:checked`);
        answers[`a${String(i).padStart(2, '0')}`] = selected ? parseInt(selected.value) : 0;
    }
    
    // b01~b07: 인지기능 (q13~q19)
    // "해당하는 증상이 없다"가 선택되어 있으면 모든 질문을 0으로 처리
    const noSymptom2 = document.getElementById('no-symptom-2');
    if (noSymptom2 && noSymptom2.checked) {
        for (let i = 1; i <= 7; i++) {
            answers[`b${String(i).padStart(2, '0')}`] = 0;
        }
    } else {
        for (let i = 13; i <= 19; i++) {
            const selected = document.querySelector(`input[name="q${i}"]:checked`);
            answers[`b${String(i-12).padStart(2, '0')}`] = selected ? parseInt(selected.value) : 0;
        }
    }
    
    // c01~c14: 행동변화 (q20~q33)
    // "해당하는 증상이 없다"가 선택되어 있으면 모든 질문을 0으로 처리
    const noSymptom3 = document.getElementById('no-symptom-3');
    if (noSymptom3 && noSymptom3.checked) {
        for (let i = 1; i <= 14; i++) {
            answers[`c${String(i).padStart(2, '0')}`] = 0;
        }
    } else {
        for (let i = 20; i <= 33; i++) {
            const selected = document.querySelector(`input[name="q${i}"]:checked`);
            answers[`c${String(i-19).padStart(2, '0')}`] = selected ? parseInt(selected.value) : 0;
        }
    }
    
    // d01~d09: 간호처치 (q34~q42)
    // "해당하는 증상이 없다"가 선택되어 있으면 모든 질문을 0으로 처리
    const noSymptom4 = document.getElementById('no-symptom-4');
    if (noSymptom4 && noSymptom4.checked) {
        for (let i = 1; i <= 9; i++) {
            answers[`d${String(i).padStart(2, '0')}`] = 0;
        }
    } else {
        for (let i = 34; i <= 42; i++) {
            const selected = document.querySelector(`input[name="q${i}"]:checked`);
            answers[`d${String(i-33).padStart(2, '0')}`] = selected ? parseInt(selected.value) : 0;
        }
    }
    
    // e01~e10: 재활 (q43~q52)
    const eMapping = [43, 44, 45, 46, 47, 48, 49, 50, 51, 52];
    for (let i = 0; i < 10; i++) {
        const selected = document.querySelector(`input[name="q${eMapping[i]}"]:checked`);
        answers[`e${String(i+1).padStart(2, '0')}`] = selected ? parseInt(selected.value) : 0;
    }
    
    return answers;
}

// 각 섹션별 합계 계산 (a_sum, b_sum, c_sum, d_sum, e_sum)
function calculateSums(answers) {
    const sums = {};
    sums.a_sum = 0; // 신체기능 합계
    for (let i = 1; i <= 12; i++) {
        sums.a_sum += answers[`a${String(i).padStart(2, '0')}`] || 0;
    }
    sums.b_sum = 0; // 인지기능 합계
    for (let i = 1; i <= 7; i++) {
        sums.b_sum += answers[`b${String(i).padStart(2, '0')}`] || 0;
    }
    sums.c_sum = 0; // 행동변화 합계
    for (let i = 1; i <= 14; i++) {
        sums.c_sum += answers[`c${String(i).padStart(2, '0')}`] || 0;
    }
    sums.d_sum = 0; // 간호처치 합계
    for (let i = 1; i <= 9; i++) {
        sums.d_sum += answers[`d${String(i).padStart(2, '0')}`] || 0;
    }
    sums.e_sum = 0; // 재활 합계
    for (let i = 1; i <= 10; i++) {
        sums.e_sum += answers[`e${String(i).padStart(2, '0')}`] || 0;
    }
    return sums;
}

// 환산점수 계산 (합계를 0~100점으로 변환)
function calculateConver(sums) {
    const conver = {};
    
    // a_conver
    const aMap = {
        12: 0, 13: 13.19, 14: 22.24, 15: 28.04, 16: 32.38, 17: 35.92,
        18: 38.96, 19: 41.68, 20: 44.18, 21: 46.52, 22: 48.76, 23: 50.93,
        24: 53.06, 25: 55.17, 26: 57.3, 27: 59.46, 28: 61.71, 29: 64.06,
        30: 66.59, 31: 69.36, 32: 72.5, 33: 76.22, 34: 81.02, 35: 88.4, 36: 100
    };
    conver.a_conver = aMap[sums.a_sum] || 0;
    
    // b_conver
    const bMap = { 0: 0, 1: 19.71, 2: 33.81, 3: 44.61, 4: 54.75, 5: 65.71, 6: 80.06, 7: 100 };
    conver.b_conver = bMap[sums.b_sum] || 0;
    
    // c_conver
    const cMap = {
        0: 0, 1: 15.88, 2: 25.55, 3: 32.1, 4: 37.29, 5: 41.8, 6: 45.95,
        7: 49.94, 8: 53.93, 9: 58.08, 10: 62.59, 11: 67.8, 12: 74.37, 13: 84.37, 14: 100
    };
    conver.c_conver = cMap[sums.c_sum] || 0;
    
    // d_conver
    const dMap = { 0: 0, 1: 19.84, 2: 36.9, 3: 47.84, 4: 55.81, 5: 62.53, 6: 68.98, 7: 76.11, 8: 85.86, 9: 100 };
    conver.d_conver = dMap[sums.d_sum] || 0;
    
    // e_conver
    const eMap = {
        10: 0, 11: 11.51, 12: 19.43, 13: 24.72, 14: 28.93, 15: 32.62, 16: 36.06,
        17: 39.46, 18: 42.96, 19: 46.69, 20: 50.72, 21: 54.97, 22: 59.2, 23: 63.19,
        24: 66.93, 25: 70.53, 26: 74.16, 27: 78.07, 28: 82.75, 29: 89.57, 30: 100
    };
    conver.e_conver = eMap[sums.e_sum] || 0;
    
    return conver;
}

// 8개 서비스군 점수 계산 (의사결정 트리 알고리즘)
function calculateServices(answers, sums, conver) {
    const services = {};
    services.service1 = calculateService1(answers, conver); // 청결
    services.service2 = calculateService2(answers, sums, conver); // 이동
    services.service3 = calculateService3(answers, conver); // 식사
    services.service4 = calculateService4(answers, conver); // 기능보조
    services.service5 = calculateService5(answers, conver); // 배변
    services.service6 = calculateService6(answers, conver); // 배뇨
    services.service7 = calculateService7(answers, conver); // 복합
    services.service8 = calculateService8(answers, conver); // 재활훈련
    return services;
}

// Service1: 청결 수형분석 (의사결정 트리)
function calculateService1(answers, conver) {
    const a_conver = conver.a_conver;
    const b_conver = conver.b_conver;
    const a03 = answers.a03 || 0;
    const a10 = answers.a10 || 0;
    const b04 = answers.b04 || 0;
    const b02 = answers.b02 || 0;
    const e_conver = conver.e_conver;
    const c_conver = conver.c_conver;
    
    if (a_conver <= 34.15) {
        if (a_conver <= 17.72) {
            if (b_conver <= 9.86) {
                if (a_conver <= 6.59) {
                    return 1.2;
                } else {
                    return 3.0;
                }
            } else {
                if (b_conver <= 39.21) {
                    return 2.9;
                } else {
                    return 4.1;
                }
            }
        } else {
            if (b04 == 0) {
                return 5.3;
            } else {
                return 8.0;
            }
        }
    } else {
        if (a03 <= 2) {
            if (a10 == 1) {
                return 8.6;
            } else {
                if (b02 == 0) {
                    return 9.0;
                } else {
                    return 13.0;
                }
            }
        } else {
            if (a10 == 1) {
                return 11.6;
            } else {
                if (e_conver > 40.16) {
                    return 17.2;
                } else {
                    if (c_conver <= 60.34) {
                        return 15.4;
                    } else {
                        return 19.6;
                    }
                }
            }
        }
    }
}

// Service2: 배설 수형분석
function calculateService2(answers, sums, conver) {
    const a06 = answers.a06 || 0;
    const a12 = answers.a12 || 0;
    const a01 = answers.a01 || 0;
    const a08 = answers.a08 || 0;
    const a10 = answers.a10 || 0;
    const a02 = answers.a02 || 0;
    const a03 = answers.a03 || 0;
    const a05 = answers.a05 || 0;
    const a11 = answers.a11 || 0;
    const a_conver = conver.a_conver;
    const c_conver = conver.c_conver;
    const b04 = answers.b04 || 0;
    const b02 = answers.b02 || 0;
    const b06 = answers.b06 || 0;
    const c03 = answers.c03 || 0;
    const c09 = answers.c09 || 0;
    const d04 = answers.d04 || 0;
    
    if (a06 == 1) {
        if (a12 == 1) {
            if (a01 >= 2) {
                return 2.6;
            } else {
                if (a_conver == 0) {
                    if (b06 == 1) {
                        return 1.2;
                    } else {
                        if (c_conver <= 15.58) {
                            return 0.3;
                        } else {
                            return 0.7;
                        }
                    }
                } else {
                    if (answers.e09 == 1) {
                        return 1.0;
                    } else {
                        if (b02 == 0) {
                            return 1.2;
                        } else {
                            return 2.5;
                        }
                    }
                }
            }
        } else if (a12 == 2) {
            if (a08 >= 2) {
                return 8.3;
            } else {
                if (a10 == 1) {
                    return 2.9;
                } else {
                    return 5.0;
                }
            }
        } else if (a12 == 3) {
            if (c09 == 1) {
                return 15.0;
            } else {
                if (a02 == 1) {
                    return 5.3;
                } else {
                    return 10.2;
                }
            }
        }
    } else {
        if (a05 == 1) {
            return 6.8;
        } else {
            if (d04 == 0) {
                if (a11 == 3) {
                    return 12.5;
                } else {
                    return 8.8;
                }
            } else {
                if (c03 == 0) {
                    return 12.8;
                } else {
                    return 18.7;
                }
            }
        }
    }
    return 0;
}

// Service3: 식사 수형분석
function calculateService3(answers, conver) {
    const a05 = answers.a05 || 0;
    const a03 = answers.a03 || 0;
    const a07 = answers.a07 || 0;
    const a10 = answers.a10 || 0;
    const a11 = answers.a11 || 0;
    const a_conver = conver.a_conver;
    const c09 = answers.c09 || 0;
    const e_conver = conver.e_conver;
    
    if (a05 <= 2) {
        if (a03 <= 2) {
            if (a03 == 1) {
                if (a_conver <= 6.59) {
                    return 7.1;
                } else {
                    return 9.4;
                }
            } else if (a03 == 2) {
                if (a07 >= 2) {
                    return 15.1;
                } else {
                    if (c09 == 0) {
                        return 11.5;
                    } else {
                        return 14.3;
                    }
                }
            } else if (a03 == 3) {
                if (a10 == 3) {
                    return 23.4;
                } else {
                    if (a11 == 1) {
                        return 13.9;
                    } else {
                        if (e_conver <= 30.77) {
                            return 17.5;
                        } else {
                            return 21.4;
                        }
                    }
                }
            }
        }
    } else {
        if (e_conver <= 41.21) {
            return 31.7;
        } else {
            return 37.6;
        }
    }
    return 0;
}

// Service4: 기능보조 수형분석
function calculateService4(answers, conver) {
    const a_conver = conver.a_conver;
    const a10 = answers.a10 || 0;
    const a03 = answers.a03 || 0;
    const a07 = answers.a07 || 0;
    const c11 = answers.c11 || 0;
    const c_conver = conver.c_conver;
    const d04 = answers.d04 || 0;
    const e03 = answers.e03 || 0;
    
    if (a_conver <= 47.64) {
        if (a_conver <= 25.14) {
            if (a_conver <= 6.59) {
                return 1.2;
            } else {
                return 2.7;
            }
        } else {
            if (a10 == 1) {
                if (a03 == 3) {
                    return 6.8;
                } else {
                    if (e03 == 1) {
                        return 3.6;
                    } else {
                        return 6.0;
                    }
                }
            } else {
                if (c11 == 0) {
                    return 6.6;
                } else {
                    return 9.2;
                }
            }
        }
    } else {
        if (a03 <= 2) {
            if (a07 == 3) {
                return 10.9;
            } else {
                if (c_conver <= 28.83) {
                    return 6.4;
                } else {
                    return 9.3;
                }
            }
        } else {
            if (d04 == 0) {
                return 14.0;
            } else {
                return 18.7;
            }
        }
    }
}

// Service5: 행동변화대응 수형분석
function calculateService5(answers, conver) {
    const c_conver = conver.c_conver;
    const a_conver = conver.a_conver;
    const b_conver = conver.b_conver;
    const a02 = answers.a02 || 0;
    const c09 = answers.c09 || 0;
    
    if (c_conver <= 34.69) {
        if (c_conver <= 7.79) {
            if (a_conver <= 17.71) {
                return 0.6;
            } else {
                return 0.8;
            }
        } else {
            if (b_conver <= 60.24) {
                return 0.9;
            } else {
                return 1.3;
            }
        }
    } else {
        if (b_conver <= 39.21) {
            return 1.4;
        } else {
            if (c09 == 0) {
                return 1.6;
            } else {
                if (a02 <= 2) {
                    return 2.2;
                } else {
                    return 3.2;
                }
            }
        }
    }
}

// Service6: 간접지원 수형분석
function calculateService6(answers, conver) {
    const a_conver = conver.a_conver;
    const a12 = answers.a12 || 0;
    const a05 = answers.a05 || 0;
    const c09 = answers.c09 || 0;
    const c03 = answers.c03 || 0;
    const c04 = answers.c04 || 0;
    const c_conver = conver.c_conver;
    
    if (a_conver <= 6.59) {
        return 12.5;
    } else if (a_conver > 6.59 && a_conver <= 25.14) {
        return 16.9;
    } else if (a_conver > 25.14) {
        if (c09 == 1) {
            if (c_conver <= 56.0) {
                return 21.7;
            } else {
                return 28.4;
            }
        } else {
            if (a12 == 1) {
                return 17.6;
            } else {
                if (c03 == 1) {
                    return 23.0;
                } else {
                    if (a05 == 1) {
                        return 17.3;
                    } else {
                        if (c04 == 0) {
                            return 19.7;
                        } else {
                            return 23.6;
                        }
                    }
                }
            }
        }
    }
    return 0;
}

// Service7: 간호처치 수형분석
function calculateService7(answers, conver) {
    const d04 = answers.d04 || 0;
    const d_conver = conver.d_conver;
    const a05 = answers.a05 || 0;
    const a03 = answers.a03 || 0;
    const c04 = answers.c04 || 0;
    const c07 = answers.c07 || 0;
    const e02 = answers.e02 || 0;
    
    if (d04 == 1) {
        if (a05 == 3) {
            return 22.5;
        } else {
            if (a03 <= 2) {
                return 9.6;
            } else {
                return 14.7;
            }
        }
    } else {
        if (d_conver == 19.84) {
            return 9.6;
        } else if (d_conver > 19.84) {
            return 14.6;
        } else if (d_conver == 0) {
            if (c04 == 1) {
                return 9.7;
            } else {
                if (e02 == 1) {
                    if (c07 == 0) {
                        return 6.7;
                    } else {
                        return 8.1;
                    }
                } else {
                    if (a03 <= 2) {
                        return 7.4;
                    } else {
                        return 11.6;
                    }
                }
            }
        }
    }
    return 0;
}

// Service8: 재활훈련 수형분석
function calculateService8(answers, conver) {
    const e_conver = conver.e_conver;
    const a01 = answers.a01 || 0;
    const a02 = answers.a02 || 0;
    const a03 = answers.a03 || 0;
    const a07 = answers.a07 || 0;
    const a08 = answers.a08 || 0;
    const b03 = answers.b03 || 0;
    const c03 = answers.c03 || 0;
    const c07 = answers.c07 || 0;
    
    if (e_conver == 0) {
        if (c07 == 0) {
            return 2.5;
        } else {
            return 3.7;
        }
    } else if (e_conver > 0 && e_conver <= 39.46) {
        if (a02 == 3) {
            if (a07 <= 2) {
                return 2.1;
            } else {
                return 4.2;
            }
        } else {
            if (a08 >= 2) {
                return 6.3;
            } else {
                if (b03 == 0) {
                    if (a03 == 1) {
                        return 4.0;
                    } else {
                        return 5.7;
                    }
                } else {
                    if (a01 == 1) {
                        return 3.8;
                    } else {
                        return 2.7;
                    }
                }
            }
        }
    } else if (e_conver > 39.46) {
        if (c03 == 0) {
            return 4.8;
        } else {
            return 6.3;
        }
    }
    return 0;
}

// 총점 및 치매 여부에 따른 등급 결정
// 5등급(45~50점)·인지지원등급(45점 미만)은 치매 확진/가능성 필수
function determineGrade(serviceTotal, hasDementia) {
    if (serviceTotal >= 95) return '1등급';
    if (serviceTotal >= 75) return '2등급';
    if (serviceTotal >= 60) return '3등급';
    if (serviceTotal >= 51) return '4등급';
    // 5등급(45~50점): 치매 조건 필수
    if (serviceTotal >= 45) {
        return hasDementia ? '5등급 (또는 인지지원등급)' : '판정보류';
    }
    // 인지지원등급(45점 미만): 치매 조건 필수
    return hasDementia ? '인지지원등급' : '판정보류';
}

// 치매 확인 팝업 표시
function showDementiaModal() {
    const modal = document.getElementById('dementiaModal');
    if (modal) {
        modal.style.display = 'flex';
        document.querySelectorAll('#dementiaModal input[name="q_dementia"]').forEach(r => { r.checked = false; });
        document.querySelectorAll('#dementiaModal .answer-btn').forEach(btn => btn.classList.remove('selected'));
    }
}

// 치매 확인 팝업 닫기
function closeDementiaModal() {
    const modal = document.getElementById('dementiaModal');
    if (modal) modal.style.display = 'none';
}

// 치매 확인 팝업 내 선택 스타일
function updateDementiaModalStyle(input) {
    const container = input.closest('#dementiaModal');
    if (!container) return;
    container.querySelectorAll('.answer-btn').forEach(btn => btn.classList.remove('selected'));
    if (input.checked) input.closest('.answer-btn').classList.add('selected');
}

// 치매 확인 팝업에서 결과보기 클릭
function submitFromDementiaModal() {
    const checked = document.querySelector('#dementiaModal input[name="q_dementia"]:checked');
    if (!checked) {
        alert('마지막 질문에 답변을 선택해 주세요.');
        return;
    }
    closeDementiaModal();
    calculateResults();
}

// 모든 섹션의 미답변 문항 확인
function checkAllSectionsAnswered() {
    for (let sectionNum = 1; sectionNum <= totalSections; sectionNum++) {
        const unansweredQuestion = checkUnansweredQuestions(sectionNum);
        if (unansweredQuestion) {
            // 해당 섹션으로 이동 (헤더 스크롤 생략 → 이후 scrollToQuestion으로 미답변 문항으로 이동)
            const questionPage = parseInt(unansweredQuestion.getAttribute('data-page')) || 1;
            currentPage[sectionNum] = questionPage;
            showSection(sectionNum, true);
            showPage(questionPage);
            // 메시지 표시 및 스크롤 (섹션 전환·레이아웃 완료 후)
            setTimeout(() => {
                showUnansweredMessage(unansweredQuestion, true);
            }, 400);
            return false;
        }
    }
    return true;
}

// 결과 계산 및 표시 (메인 함수)
function calculateResults() {
    // 모든 섹션의 답변 확인
    if (!checkAllSectionsAnswered()) {
        return; // 미답변 문항이 있으면 계산하지 않음
    }
    
    const answers = collectAnswers();
    const sums = calculateSums(answers);
    const conver = calculateConver(sums);
    const services = calculateServices(answers, sums, conver);
    
    const serviceTotal = Object.values(services).reduce((sum, val) => sum + val, 0);
    const dementiaInput = document.querySelector('input[name="q_dementia"]:checked');
    const hasDementia = dementiaInput && dementiaInput.value === 'yes';
    const grade = determineGrade(serviceTotal, hasDementia);
    
    showResults({ answers, sums, conver, services, serviceTotal, grade });
}

// 결과 화면 표시 (HTML 동적 생성)
function showResults(results) {
    lastResultsForKakao = { serviceTotal: results.serviceTotal, grade: results.grade };
    document.body.classList.add('results-view');
    
    // 테스트 영역 숨기기, 결과 영역 표시
    const headerWrapper = document.querySelector('.header-wrapper');
    const testForm = document.getElementById('testForm');
    if (headerWrapper) headerWrapper.style.display = 'none';
    if (testForm) testForm.style.display = 'none';
    
    const resultsDiv = document.getElementById('results');
    resultsDiv.style.display = 'block';
    
    const gradeNum = getGradeNumber(results.grade);
    const gradeTitle = gradeNum === '판정보류' ? '판정보류' 
        : (gradeNum === '인지지원' ? '인지지원등급' : `${gradeNum}등급`);
    
    let html = '';
    
    // 1. 테스트 결과 요약 (상단)
    html += '<div class="result-summary">';
    html += '<h2 class="result-title">장기요양등급 모의 테스트 결과</h2>';
    // 소수점 첫째 자리까지 표시 (소수점이 있을 때만)
    const displayScore = results.serviceTotal % 1 === 0 
        ? results.serviceTotal.toString() 
        : results.serviceTotal.toFixed(1);
    html += `<div class="total-score">총 점수: <span class="score-highlight">${displayScore}</span> <span class="score-unit">점</span></div>`;
    html += `<div class="predicted-grade">테스트 결과 예상등급은 <span class="grade-highlight">${gradeTitle}</span> 입니다.</div>`;
    html += '<div class="disclaimer-text">본 테스트 결과는 국민건강보험공단의 장기요양등급 판정 기준에 근거하여 작성되었으나, 실제 등급과는 다를 수 있습니다.<br>실제 등급 판정은 방문 면담 조사와 의사소견서 등을 기반으로 등급판정위원회의 심의를 거쳐 결정됩니다.</div>';
    html += '</div>';
    
    // 2. 장기요양인정점수 구간별 등급 기준 (중간)
    html += '<div class="grade-criteria-section">';
    html += '<h3 class="criteria-title">장기요양인정점수 구간별 장기요양인정 등급 기준</h3>';
    html += '<div class="criteria-reference">*노인장기요양보험법시행령 제7조</div>';
    html += '<div class="grade-boxes-container">';
    
    const grades = [
        { num: 1, score: '95점 이상', desc: '전적도움' },
        { num: 2, score: '75점 ~ 94점', desc: '상당 부분 도움' },
        { num: 3, score: '60점 ~ 74점', desc: '부분적 도움' },
        { num: 4, score: '51점 ~ 59점', desc: '일정부분 도움' },
        { num: 5, score: '45점 ~ 50점', desc: '노인성질병 치매' },
        { num: '인지지원', score: '44점 미만', desc: '노인성질병 치매' }
    ];
    
    grades.forEach(grade => {
        const isResult = (gradeNum === '판정보류') ? false 
            : (grade.num === gradeNum || (grade.num === '인지지원' && gradeNum === '인지지원'));
        html += `<div class="grade-box ${isResult ? 'result-grade' : ''}">`;
        html += `<div class="grade-box-number">${grade.num === '인지지원' ? '인지지원' : grade.num}등급</div>`;
        html += `<div class="grade-box-score">${grade.score}</div>`;
        html += `<div class="grade-box-desc">${grade.desc}</div>`;
        html += '</div>';
    });
    
    html += '</div>'; // grade-boxes-container
    html += '</div>'; // grade-criteria-section
    
    // 3. 해당 등급의 혜택 또는 판정보류 안내 (하단)
    html += '<div class="benefit-section">';
    if (gradeNum === '판정보류') {
        html += '<h3 class="benefit-title">판정보류에 대한 안내</h3>';
        html += '<div class="benefit-description deferred-benefit-content">';
        html += '<p>■ 일상생활을 스스로 수행할 수 있거나, 도움이 필요하지만 요양급여 대상 수준(장기요양인정 점수)에는 미치지 못한다고 판단된 경우입니다.</p>';
        html += '<p>■ 총 점수 50점 이하는 노인성질병인 치매가 있어야만 5등급 또는 인지지원등급을 받으실 수 있습니다.</p>';
        html += '<p>■ 등급외 판정을 받더라도 지자체에서 제공하는 노인 돌봄 서비스(가사 지원 등)를 받을 수 있습니다.</p>';
        html += '</div>';
    } else {
        html += `<h3 class="benefit-title">${gradeTitle}의 경우 받으실 수 있는 혜택</h3>`;
        const benefitText = getBenefitText(gradeNum);
        html += `<div class="benefit-description">${benefitText}</div>`;
        
        // 등급별 서비스 이용 가능 여부 표시
        html += '<div class="service-availability">';
        html += '<div class="grade-indicators">';
        grades.forEach(grade => {
            const isResult = (grade.num === gradeNum || 
                             (grade.num === '인지지원' && gradeNum === '인지지원'));
            let onClickValue;
            if (grade.num === '인지지원') {
                onClickValue = "'인지지원'";
            } else {
                onClickValue = grade.num;
            }
            html += `<div class="grade-indicator ${isResult ? 'active' : ''}" onclick="showGradeBenefits(${onClickValue})">${grade.num}등급</div>`;
        });
        html += '</div>';
        
        // 서비스 바들 - 등급 범위에 맞게 부분 표시
        html += '<div class="service-bars">';
        const isFacilityAvailable = typeof gradeNum === 'number' && gradeNum >= 1 && gradeNum <= 3;
        html += '<div class="service-bar-wrapper">';
        html += `<div class="service-bar facility-bar service-bar-1to3 ${!isFacilityAvailable ? 'disabled' : ''}">요양원, 노인요양공동생활가정 등 시설 입소 가능</div>`;
        html += '</div>';
        const isDaycareAvailable = (typeof gradeNum === 'number' && gradeNum >= 2 && gradeNum <= 5) || gradeNum === '인지지원';
        html += '<div class="service-bar-wrapper">';
        html += '<div class="service-bar-spacer service-bar-spacer-1"></div>';
        html += `<div class="service-bar daycare-bar service-bar-2to6 ${!isDaycareAvailable ? 'disabled' : ''}">주·야간보호(데이케어센터) 이용 가능</div>`;
        html += '</div>';
        const isHomecareAvailable = typeof gradeNum === 'number' && gradeNum >= 1 && gradeNum <= 5;
        html += '<div class="service-bar-wrapper">';
        html += `<div class="service-bar homecare-bar service-bar-1to5 ${!isHomecareAvailable ? 'disabled' : ''}">방문요양, 방문목욕, 방문간호 이용 가능</div>`;
        html += '</div>';
        html += '</div>';
        html += '</div>'; // service-availability
    }
    html += '</div>'; // benefit-section
    
    // 4. 급여 종류 설명
    html += '<div class="benefit-types-section">';
    html += '<div class="benefit-type-item">';
    html += '<h4 class="benefit-type-title">재가급여</h4>';
    html += '<p class="benefit-type-content">재가급여는 가정에서 거주하면서 이용하는 급여입니다. 방문요양, 방문목욕, 방문간호, 주·야간보호, 단기보호(9일 이내), 인지활동형 방문요양, 복지용구 이용이 해당됩니다.</p>';
    html += '</div>';
    
    html += '<div class="benefit-type-item">';
    html += '<h4 class="benefit-type-title">시설급여</h4>';
    html += '<p class="benefit-type-content">시설급여는 가정이 아닌 시설에서 24시간 거주하면서 이용하는 급여입니다. 노인요양시설(10인 이상 입소), 노인요양공동생활가정(5~9인 입소)이 해당됩니다.</p>';
    html += '</div>';
    
    html += '<div class="benefit-type-item">';
    html += '<h4 class="benefit-type-title">특별현금급여</h4>';
    html += '<p class="benefit-type-content">특별현금급여는 장기요양기관을 이용하기 어려운 경우(거주지역이 원거리로 시설이 부족한 경우, 자연재해, 신체·정신·성격상의 문제 등 법령에서 정한 사유)에 장기요양급여를 받기 어려운 경우 가족 등으로부터 방문요양에 상당하는 요양서비스를 제공받는 경우에 현금으로 지급하는 급여입니다.</p>';
    html += '</div>';
    
    html += '<div class="benefit-type-item">';
    html += '<h4 class="benefit-type-title">치매가족휴가제</h4>';
    html += '<p class="benefit-type-content">치매가족휴가제는 치매 어르신을 돌보는 가족이 돌봄을 제공할 수 없는 경우 일정 기간 내 월 한도액과 관계없이 단기보호 또는 종일형 방문요양을 이용할 수 있는 제도입니다.</p>';
    html += '</div>';
    html += '</div>'; // benefit-types-section
    
    // 5. 전문가 상담
    html += '<div class="expert-consultation-section">';
    html += '<h4 class="expert-consultation-title">전문가 무료 상담 진행 중!</h4>';
    html += '<p class="expert-consultation-content">부담없이 상담 신청해 주세요. 궁금하신 내용에 대한 상세한 설명과 어르신에게 가장 좋은 도움의 안내는 물론, 등급 신청도 무료로 대행하여 드립니다. 만약 이미 장기요양등급을 받으셨다면, 장기요양급여 제공 계획 수립과 급여 제공까지의 전 과정을 성심껏 도와드리겠습니다. 아래의 "카톡으로 문의하기"를 클릭하셔서 글을 남겨주시면 됩니다.</p>';
    html += '</div>';
    
    // 6. 하단 버튼
    html += '<div class="result-actions-bottom">';
    html += '<button type="button" class="btn-retest" onclick="restartTest()">테스트 다시 하기</button>';
    html += '<button type="button" class="btn-toktalk" onclick="openKakaoChat()">카카오톡 상담</button>';
    html += '</div>';
    
    resultsDiv.innerHTML = html;
    
    // 버튼이 제대로 생성되었는지 확인 및 강제 표시
    setTimeout(() => {
        const actionsBottom = document.querySelector('.result-actions-bottom');
        if (actionsBottom) {
            actionsBottom.style.display = 'flex';
            actionsBottom.style.visibility = 'visible';
        }
    }, 100);
    
    // 페이지 상단으로 스크롤
    setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 200);
}

// 등급 선택 시 혜택 표시
function showGradeBenefits(selectedGradeNum) {
    const benefitSection = document.querySelector('.benefit-section');
    if (!benefitSection) return;
    
    const gradeTitle = selectedGradeNum === '인지지원' ? '인지지원등급' : `${selectedGradeNum}등급`;
    const benefitText = getBenefitText(selectedGradeNum);
    
    // 제목 업데이트
    const benefitTitle = benefitSection.querySelector('.benefit-title');
    if (benefitTitle) {
        benefitTitle.innerHTML = `${gradeTitle}의 경우 받으실 수 있는 혜택`;
    }
    
    // 설명 업데이트
    const benefitDescription = benefitSection.querySelector('.benefit-description');
    if (benefitDescription) {
        benefitDescription.innerHTML = benefitText;
    }
    
    // 등급 선택 버튼 활성화 상태 업데이트
    const gradeIndicators = benefitSection.querySelectorAll('.grade-indicator');
    gradeIndicators.forEach(indicator => {
        const indicatorText = indicator.textContent.trim();
        const isActive = (selectedGradeNum === '인지지원' && indicatorText === '인지지원등급') ||
                        (typeof selectedGradeNum === 'number' && indicatorText === `${selectedGradeNum}등급`);
        if (isActive) {
            indicator.classList.add('active');
        } else {
            indicator.classList.remove('active');
        }
    });
    
    // 서비스 바 업데이트
    const facilityBar = benefitSection.querySelector('.facility-bar');
    const daycareBar = benefitSection.querySelector('.daycare-bar');
    const homecareBar = benefitSection.querySelector('.homecare-bar');
    
    // 시설 입소: 1등급~3등급
    const isFacilityAvailable = typeof selectedGradeNum === 'number' && selectedGradeNum >= 1 && selectedGradeNum <= 3;
    if (facilityBar) {
        if (isFacilityAvailable) {
            facilityBar.classList.remove('disabled');
        } else {
            facilityBar.classList.add('disabled');
        }
    }
    
    // 주·야간보호: 2등급~인지지원등급
    const isDaycareAvailable = (typeof selectedGradeNum === 'number' && selectedGradeNum >= 2 && selectedGradeNum <= 5) || selectedGradeNum === '인지지원';
    if (daycareBar) {
        if (isDaycareAvailable) {
            daycareBar.classList.remove('disabled');
        } else {
            daycareBar.classList.add('disabled');
        }
    }
    
    // 방문요양 등: 1등급~5등급
    const isHomecareAvailable = typeof selectedGradeNum === 'number' && selectedGradeNum >= 1 && selectedGradeNum <= 5;
    if (homecareBar) {
        if (isHomecareAvailable) {
            homecareBar.classList.remove('disabled');
        } else {
            homecareBar.classList.add('disabled');
        }
    }
}

// 등급별 혜택 텍스트 가져오기
function getBenefitText(gradeNum) {
    const benefitTexts = {
        1: '심신의 기능상태 장애로 일상생활에서 전적으로 다른 사람의 도움이 필요한 등급으로, 재가급여 또는 시설급여 이용이 가능합니다. <span style="color: red;">2026년도 재가급여 기준 매월 2,512,900원, 보장구의 경우 년간 160만원 한도로 지원</span>되며, 이 중 본인부담금은 6%에서 최대15%(기초생활수급자는 면제)이고, 나머지는 공단 및 지자체에서 부담합니다. 시설급여 이용 시 보장구는 제외됩니다.',
        2: '심신의 기능상태 장애로 일상생활에서 상당 부분 다른 사람의 도움이 필요한 등급으로, 재가급여 또는 시설급여 이용이 가능합니다. <span style="color: red;">2026년도 재가급여 기준 매월 2,331,200원, 보장구의 경우 년간 160만원 한도로 지원</span>되며, 이 중 본인부담금은 6%에서 최대15%(기초생활수급자는 면제)이고, 나머지는 공단 및 지자체에서 부담합니다. 시설급여 이용 시 보장구는 제외됩니다.',
        3: '심신의 기능상태 장애로 일상생활에서 부분적으로 다른 사람의 도움이 필요한 등급으로 재가급여 이용이 가능합니다. <span style="color: red;">2026년도 재가급여 기준 매월 1,528,200원, 보장구의 경우 년간 160만원 한도로 지원</span>되며, 이 중 본인부담금은 6%에서 최대15%(기초생활수급자는 면제)이고, 나머지는 공단 및 지자체에서 부담합니다.<div class="benefit-note">※ 만약, 시설급여 이용이 필요한 경우 "장기요양 급여종류∙내용 변경신청"을 할 수 있으며, 시설급여 이용 시 보장구는 제외됩니다.</div>',
        4: '심신의 기능상태 장애로 일상생활에서 일정 부분 다른 사람의 도움이 필요한 등급으로 재가급여 이용이 가능합니다. <span style="color: red;">2026년도 재가급여 기준 매월 1,409,700원, 보장구의 경우 년간 160만원 한도로 지원</span>되며, 이 중 본인부담금은 6%에서 최대15%(기초생활수급자는 면제)이고, 나머지는 공단 및 지자체에서 부담합니다.',
        5: '치매(노인장기요양보험법 시행령 제2조에 따른 노인성 질병에 해당하는 치매로 한정)환자로서 재가급여 이용이 가능합니다. <span style="color: red;">2026년도 재가급여 기준 매월 1,208,900원, 보장구의 경우 년간 160만원 한도로 지원</span>되며, 이 중 본인부담금은 6%에서 최대15%(기초생활수급자는 면제)이고, 나머지는 공단 및 지자체에서 부담합니다.',
        '인지지원': '치매(노인장기요양보험법 시행령 제2조에 따른 노인성 질병에 해당하는 치매로 한정)환자로서 재가급여 중 주야간보호급여 이용이 가능합니다. <span style="color: red;">2026년도 재가급여 기준 매월 676,320원 한도로 지원</span>되며, 이 중 본인부담금은 6%에서 최대15%(기초생활수급자는 면제)이고, 나머지는 공단 및 지자체에서 부담합니다.<div class="benefit-note">* 주야간보호란 하루 중 일정 시간동안 이용자를 보호하여 신체∙인지활동 지원 및 심신기능의 유지∙향상을 위한 교육∙훈련 등을 제공합니다.</div>'
    };
    
    return benefitTexts[gradeNum] || benefitTexts[4];
}

// 답변 내용을 텍스트로 포맷팅하는 함수
function formatAnswersAsText() {
    const testFormElement = document.getElementById('testForm');
    if (!testFormElement) return '';
    
    const sectionTitles = {
        1: '신체기능',
        2: '인지기능',
        3: '행동변화',
        4: '간호처치',
        5: '재활'
    };
    
    let text = '=== 장기요양등급 테스트 답변 ===\n\n';
    
    for (let sectionNum = 1; sectionNum <= totalSections; sectionNum++) {
        const section = document.getElementById(`section${sectionNum}`);
        if (!section) continue;
        
        text += `[${sectionTitles[sectionNum]}]\n`;
        
        const questions = section.querySelectorAll('.question-item');
        questions.forEach((question, index) => {
            const isCheckboxQuestion = question.classList.contains('checkbox-question');
            const isNoSymptomItem = question.classList.contains('no-symptom-item');
            
            let questionText, answerText;
            
            if (isNoSymptomItem) {
                const checkbox = question.querySelector('input[type="checkbox"]');
                const label = question.querySelector('label');
                questionText = label ? label.textContent.trim() : '해당하는 증상이 없다.';
                answerText = checkbox && checkbox.checked ? '선택함' : '선택 안함';
            } else if (isCheckboxQuestion) {
                const questionLabel = question.querySelector('.question-checkbox-label');
                questionText = questionLabel.querySelector('.question-text').textContent;
                const checkbox = questionLabel.querySelector('input[type="checkbox"]');
                answerText = checkbox && checkbox.checked ? '선택함' : '선택 안함';
            } else {
                questionText = question.querySelector('.question-text').textContent;
                const checkedInput = question.querySelector('input[type="radio"]:checked');
                if (checkedInput) {
                    const answerLabel = checkedInput.closest('.answer-btn');
                    answerText = answerLabel.querySelector('span').textContent;
                } else {
                    answerText = '선택 안함';
                }
            }
            
            text += `Q${index + 1}. ${questionText}\n`;
            text += `답변: ${answerText}\n\n`;
        });
        
        text += '\n';
    }
    
    // 결과 정보 추가
    const resultsDiv = document.getElementById('results');
    if (resultsDiv && resultsDiv.style.display !== 'none') {
        const totalScore = resultsDiv.querySelector('.score-highlight');
        const grade = resultsDiv.querySelector('.grade-highlight');
        if (totalScore && grade) {
            text += `\n=== 테스트 결과 ===\n`;
            text += `총 점수: ${totalScore.textContent}점\n`;
            text += `예상 등급: ${grade.textContent}\n`;
        }
    }
    
    return text;
}

// 전문가 문의 함수
function contactExpert() {
    // 답변 내용을 텍스트로 포맷팅
    const answerText = formatAnswersAsText();
    
    // 클립보드에 복사
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(answerText).then(() => {
            alert('답변 내용이 클립보드에 복사되었습니다.\n카카오톡 채널로 이동한 후 붙여넣기(Ctrl+V 또는 Cmd+V)하여 전문가에게 전달해주세요.');
        }).catch(() => {
            // 클립보드 복사 실패 시 텍스트 영역으로 표시
            showAnswerTextModal(answerText);
        });
    } else {
        // 클립보드 API를 지원하지 않는 경우 텍스트 영역으로 표시
        showAnswerTextModal(answerText);
    }
    
    // katalk.html로 이동 (카카오 채널 채팅 연결)
    setTimeout(() => {
        window.open('katalk.html', '_blank');
    }, 500);
}

// 답변 텍스트를 모달로 표시하는 함수 (클립보드 복사 실패 시)
function showAnswerTextModal(text) {
    // 기존 모달이 있으면 제거
    const existingModal = document.getElementById('answerTextModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // 모달 생성
    const modal = document.createElement('div');
    modal.id = 'answerTextModal';
    modal.className = 'modal';
    modal.style.display = 'flex';
    
    const modalContent = document.createElement('div');
    modalContent.className = 'modal-content';
    modalContent.style.maxWidth = '90%';
    modalContent.style.maxHeight = '80%';
    modalContent.style.overflow = 'auto';
    
    modalContent.innerHTML = `
        <div class="modal-header">
            <h2>답변 내용 복사</h2>
            <button class="modal-close" onclick="closeAnswerTextModal()">&times;</button>
        </div>
        <div class="modal-body">
            <p style="margin-bottom: 10px;">아래 내용을 복사하여 카카오톡 채널에 붙여넣기 해주세요:</p>
            <textarea id="answerTextArea" readonly style="width: 100%; height: 400px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; font-family: monospace; font-size: 12px; resize: vertical;">${text}</textarea>
            <div style="margin-top: 10px; text-align: center;">
                <button onclick="copyAnswerText()" style="padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">전체 복사</button>
            </div>
        </div>
    `;
    
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
    
    // 모달 배경 클릭 시 닫기
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeAnswerTextModal();
        }
    });
}

// 답변 텍스트 복사 함수
function copyAnswerText() {
    const textarea = document.getElementById('answerTextArea');
    if (textarea) {
        textarea.select();
        textarea.setSelectionRange(0, 99999); // 모바일 지원
        document.execCommand('copy');
        alert('답변 내용이 클립보드에 복사되었습니다!');
    }
}

// 답변 텍스트 모달 닫기
function closeAnswerTextModal() {
    const modal = document.getElementById('answerTextModal');
    if (modal) {
        modal.remove();
    }
}

// 등급 번호 추출
function getGradeNumber(grade) {
    if (grade === '판정보류') return '판정보류';
    if (grade.includes('1등급')) return 1;
    if (grade.includes('2등급')) return 2;
    if (grade.includes('3등급')) return 3;
    if (grade.includes('4등급')) return 4;
    if (grade.includes('5등급')) return 5;
    if (grade.includes('인지지원')) return '인지지원';
    return '판정보류';
}

// 답변 확인 모달 표시 (아코디언 형태로 모든 질문 표시)
function showAnswerReview() {
    // 현재 스크롤 위치 저장
    const scrollY = window.scrollY;
    
    // body 스크롤 막기
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    
    // 현재 답변 상태 저장 (모달 닫을 때 복원용)
    originalAnswers = {};
    // 라디오 버튼 저장
    const allRadios = document.querySelectorAll('#testForm input[type="radio"]');
    allRadios.forEach(radio => {
        if (!originalAnswers[radio.name]) originalAnswers[radio.name] = null;
        if (radio.checked) originalAnswers[radio.name] = radio.value;
    });
    // 체크박스 저장 (체크박스 질문 + "해당하는 증상이 없다" 체크박스)
    const allCheckboxes = testForm.querySelectorAll('.checkbox-question input[type="checkbox"], .no-symptom-item input[type="checkbox"]');
    allCheckboxes.forEach(checkbox => {
        const key = checkbox.name || checkbox.id;
        if (key) {
            if (!originalAnswers[key]) originalAnswers[key] = false;
            originalAnswers[key] = checkbox.checked;
        }
    });
    
    const modal = document.getElementById('answerReviewModal');
    const content = document.getElementById('answerReviewContent');
    
    let html = '';
    const sectionTitles = {
        1: '신체기능',
        2: '인지기능',
        3: '행동변화',
        4: '간호처치',
        5: '재활'
    };
    
    // 각 섹션별로 답변 확인
    // testForm이 숨겨져 있어도 DOM에는 존재하므로 접근 가능
    const testForm = document.getElementById('testForm');
    if (!testForm) {
        console.error('testForm을 찾을 수 없습니다.');
        return;
    }
    
    for (let sectionNum = 1; sectionNum <= totalSections; sectionNum++) {
        const section = document.getElementById(`section${sectionNum}`);
        if (!section) {
            console.warn(`섹션 ${sectionNum}을 찾을 수 없습니다.`);
            continue;
        }
        
        const questions = section.querySelectorAll('.question-item');
        if (questions.length === 0) {
            console.warn(`섹션 ${sectionNum}에 질문이 없습니다.`);
            continue;
        }
        
        let hasAnswer = false;
        let sectionHtml = `<div class="answer-review-section">`;
        sectionHtml += `<h3 class="answer-review-section-title">${sectionTitles[sectionNum]}</h3>`;
        sectionHtml += `<div class="answer-review-questions">`;
        
        questions.forEach((question, index) => {
            // 체크박스 질문인지 확인
            const isCheckboxQuestion = question.classList.contains('checkbox-question');
            const isNoSymptomItem = question.classList.contains('no-symptom-item');
            
            let questionText, answerText, answerButtonsHtml, questionName;
            
            if (isNoSymptomItem) {
                // "해당하는 증상이 없다" 체크박스 처리
                const checkbox = question.querySelector('input[type="checkbox"]');
                const label = question.querySelector('label');
                questionText = label ? label.textContent.trim() : '해당하는 증상이 없다.';
                questionName = checkbox ? (checkbox.id || checkbox.name) : '';
                
                if (checkbox && checkbox.checked) {
                    answerText = '선택함';
                    hasAnswer = true;
                } else {
                    answerText = '선택 안함';
                    hasAnswer = true;
                }
                
                answerButtonsHtml = '<div class="answer-review-buttons">';
                answerButtonsHtml += `<label class="answer-review-btn ${checkbox && checkbox.checked ? 'selected' : ''}" onclick="updateAnswerFromModalCheckbox('${questionName}')">`;
                answerButtonsHtml += `<input type="checkbox" ${checkbox && checkbox.checked ? 'checked' : ''} onchange="updateAnswerFromModalCheckbox('${questionName}')">`;
                answerButtonsHtml += `<span>${checkbox && checkbox.checked ? '선택함' : '선택 안함'}</span>`;
                answerButtonsHtml += `</label>`;
                answerButtonsHtml += '</div>';
            } else if (isCheckboxQuestion) {
                // 체크박스 질문 처리
                const questionLabel = question.querySelector('.question-checkbox-label');
                questionText = questionLabel.querySelector('.question-text').textContent;
                const checkbox = questionLabel.querySelector('input[type="checkbox"]');
                questionName = checkbox ? checkbox.name : '';
                
                if (checkbox && checkbox.checked) {
                    answerText = '선택함';
                    hasAnswer = true;
                } else {
                    answerText = '선택 안함';
                    hasAnswer = true;
                }
                
                // 체크박스 질문은 간단하게 표시
                answerButtonsHtml = '<div class="answer-review-buttons">';
                answerButtonsHtml += `<label class="answer-review-btn ${checkbox && checkbox.checked ? 'selected' : ''}" onclick="updateAnswerFromModalCheckbox('${questionName}')">`;
                answerButtonsHtml += `<input type="checkbox" ${checkbox && checkbox.checked ? 'checked' : ''} onchange="updateAnswerFromModalCheckbox('${questionName}')">`;
                answerButtonsHtml += `<span>${checkbox && checkbox.checked ? '선택함' : '선택 안함'}</span>`;
                answerButtonsHtml += `</label>`;
                answerButtonsHtml += '</div>';
            } else {
                // 라디오 버튼 질문 처리
                questionText = question.querySelector('.question-text').textContent;
                const checkedInput = question.querySelector('input[type="radio"]:checked');
                const allInputs = question.querySelectorAll('input[type="radio"]');
                questionName = allInputs.length > 0 ? allInputs[0].name : '';
                const answerButtons = question.querySelectorAll('.answer-btn');
                
                if (checkedInput) {
                    hasAnswer = true;
                    const answerLabel = checkedInput.closest('.answer-btn');
                    answerText = answerLabel.querySelector('span').textContent;
                } else {
                    hasAnswer = true;
                    answerText = '선택 안함';
                }
                
                // 답변 버튼들 HTML 생성
                answerButtonsHtml = '<div class="answer-review-buttons">';
                answerButtons.forEach(btn => {
                    const input = btn.querySelector('input[type="radio"]');
                    const span = btn.querySelector('span');
                    const isChecked = input.checked;
                    answerButtonsHtml += `<label class="answer-review-btn ${isChecked ? 'selected' : ''}" onclick="updateAnswerFromModal('${questionName}', '${input.value}')">`;
                    answerButtonsHtml += `<input type="radio" name="modal_${questionName}" value="${input.value}" ${isChecked ? 'checked' : ''} onchange="updateAnswerFromModal('${questionName}', '${input.value}')">`;
                    answerButtonsHtml += `<span>${span.textContent}</span>`;
                    answerButtonsHtml += `</label>`;
                });
                answerButtonsHtml += '</div>';
            }
            
            sectionHtml += `<div class="answer-review-item">`;
            sectionHtml += `<div class="answer-review-question" onclick="toggleAnswerReviewItem(this)">`;
            sectionHtml += `<span class="answer-review-question-text">${questionText}</span>`;
            sectionHtml += `<span class="answer-review-answer-badge ${answerText === '선택 안함' ? 'answer-not-selected' : ''}">${answerText}</span>`;
            sectionHtml += `<span class="answer-review-toggle">▼</span>`;
            sectionHtml += `</div>`;
            sectionHtml += `<div class="answer-review-content" style="display: none;">`;
            sectionHtml += answerButtonsHtml;
            sectionHtml += `</div>`;
            sectionHtml += `</div>`;
        });
        
        sectionHtml += `</div>`;
        sectionHtml += `</div>`;
        
        // 모든 질문을 표시하므로 hasAnswer 체크 제거
        html += sectionHtml;
    }
    
    // 최종확인 (치매 질문) - 팝업에 있음
    const dementiaChecked = document.querySelector('input[name="q_dementia"]:checked');
    const dementiaInputs = document.querySelectorAll('input[name="q_dementia"]');
    const dementiaAnswerText = dementiaChecked ? (dementiaChecked.value === 'yes' ? '예' : '아니오') : '선택 안함';
    let dementiaSectionHtml = `<div class="answer-review-section">`;
    dementiaSectionHtml += `<h3 class="answer-review-section-title">최종확인</h3>`;
    dementiaSectionHtml += `<div class="answer-review-questions">`;
    dementiaSectionHtml += `<div class="answer-review-item">`;
    dementiaSectionHtml += `<div class="answer-review-question" onclick="toggleAnswerReviewItem(this)">`;
    dementiaSectionHtml += `<span class="answer-review-question-text">어르신이 현재 치매로 확진되었거나 또는 치매 증상으로 인해 병원에서 치매 확진을 받을 가능성이 있나요?</span>`;
    dementiaSectionHtml += `<span class="answer-review-answer-badge ${dementiaAnswerText === '선택 안함' ? 'answer-not-selected' : ''}">${dementiaAnswerText}</span>`;
    dementiaSectionHtml += `<span class="answer-review-toggle">▼</span>`;
    dementiaSectionHtml += `</div>`;
    dementiaSectionHtml += `<div class="answer-review-content" style="display: none;">`;
    let dementiaButtonsHtml = '<div class="answer-review-buttons">';
    dementiaInputs.forEach(input => {
        const isChecked = input.checked;
        const val = input.value;
        const label = val === 'yes' ? '예' : '아니오';
        dementiaButtonsHtml += `<label class="answer-review-btn ${isChecked ? 'selected' : ''}" onclick="updateAnswerFromModal('q_dementia', '${val}')">`;
        dementiaButtonsHtml += `<input type="radio" name="modal_q_dementia" value="${val}" ${isChecked ? 'checked' : ''} onchange="updateAnswerFromModal('q_dementia', '${val}')">`;
        dementiaButtonsHtml += `<span>${label}</span>`;
        dementiaButtonsHtml += `</label>`;
    });
    dementiaButtonsHtml += '</div>';
    dementiaSectionHtml += dementiaButtonsHtml;
    dementiaSectionHtml += `</div></div></div></div>`;
    html += dementiaSectionHtml;
    
    if (html === '') {
        html = '<div class="answer-review-empty">선택한 답변이 없습니다.</div>';
    }
    
    // 결과 다시 확인하기 버튼 추가
    html += '<div class="answer-review-actions">';
    html += '<button type="button" class="btn-recalculate" onclick="recalculateResults()">결과 다시 확인하기</button>';
    html += '</div>';
    
    content.innerHTML = html;
    modal.style.display = 'flex';
    
    // 모달에 스크롤 위치 저장
    modal.dataset.scrollY = scrollY;
}

// 답변 확인 모달 닫기 (변경사항 확인 후 복원)
function closeAnswerReview() {
    const modal = document.getElementById('answerReviewModal');
    
    // body 스크롤 복원
    const scrollY = modal.dataset.scrollY || 0;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    window.scrollTo(0, parseInt(scrollY) || 0);
    
    // 수정된 데이터가 있는지 확인
    let hasChanges = false;
    if (originalAnswers) {
        // 라디오 버튼 확인
        const allRadios = document.querySelectorAll('#testForm input[type="radio"]');
        allRadios.forEach(radio => {
            if (radio.checked) {
                const originalValue = originalAnswers[radio.name];
                if (originalValue !== radio.value) {
                    hasChanges = true;
                }
            } else {
                const originalValue = originalAnswers[radio.name];
                if (originalValue !== null) {
                    hasChanges = true;
                }
            }
        });
        
        // 체크박스 확인
        const allCheckboxes = document.querySelectorAll('#testForm .checkbox-question input[type="checkbox"]');
        allCheckboxes.forEach(checkbox => {
            const originalValue = originalAnswers[checkbox.name];
            if (originalValue !== undefined && originalValue !== checkbox.checked) {
                hasChanges = true;
            }
        });
    }
    
    // 수정된 데이터가 있으면 알림 표시
    if (hasChanges) {
        alert('다시 답변 확인 하는걸로 돌아와서 X를 누르면 계산 안하고 종료 됩니다.\n수정하신 데이터는 저장이 되지 않습니다.\n저장하려면 다시 계산하기 버튼을 눌러주세요.');
    }
    
    // 원래 답변 상태로 복원
    if (originalAnswers) {
        // 모든 라디오 버튼 초기화
        const allRadios = document.querySelectorAll('#testForm input[type="radio"]');
        allRadios.forEach(radio => {
            radio.checked = false;
            const label = radio.closest('.answer-btn');
            if (label) {
                label.classList.remove('selected');
            }
        });
        
        // 모든 체크박스 초기화
        const allCheckboxes = document.querySelectorAll('#testForm .checkbox-question input[type="checkbox"]');
        allCheckboxes.forEach(checkbox => {
            checkbox.checked = false;
            updateButtonStyle(checkbox);
        });
        
        // 원래 선택된 답변 복원
        Object.keys(originalAnswers).forEach(questionName => {
            const originalValue = originalAnswers[questionName];
            
            // 체크박스인지 확인
            const checkbox = document.querySelector(`#testForm input[name="${questionName}"][type="checkbox"]`);
            if (checkbox) {
                checkbox.checked = originalValue === true;
                updateButtonStyle(checkbox);
            } else {
                // 라디오 버튼 복원
                if (originalValue !== null && originalValue !== false) {
                    const radio = document.querySelector(`#testForm input[name="${questionName}"][value="${originalValue}"]`);
                    if (radio) {
                        radio.checked = true;
                        const label = radio.closest('.answer-btn');
                        if (label) {
                            label.classList.add('selected');
                        }
                    }
                }
            }
        });
        
        // 프로그레스 바도 원래 상태로 복원
        updateProgressBars();
    }
    
    modal.style.display = 'none';
}

// 결과 다시 계산하기
function recalculateResults() {
    // 수정된 답변을 저장 (원래 상태 복원하지 않음)
    originalAnswers = null;
    
    // 모달 닫기
    const modal = document.getElementById('answerReviewModal');
    const savedScrollY = modal.dataset.scrollY || 0;
    modal.style.display = 'none';
    
    // body 스크롤 복원
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    window.scrollTo(0, parseInt(savedScrollY) || 0);
    
    // 결과 다시 계산
    calculateResults();
}

// 모달 외부 클릭 시 닫기
window.onclick = function(event) {
    const modal = document.getElementById('answerReviewModal');
    if (event.target === modal) {
        closeAnswerReview();
    }
}

// 답변 확인 항목 토글
function toggleAnswerReviewItem(questionElement) {
    const content = questionElement.nextElementSibling;
    const toggle = questionElement.querySelector('.answer-review-toggle');
    
    if (content.style.display === 'none') {
        content.style.display = 'block';
        toggle.textContent = '▲';
        toggle.style.transform = 'rotate(0deg)';
    } else {
        content.style.display = 'none';
        toggle.textContent = '▼';
        toggle.style.transform = 'rotate(0deg)';
    }
}

// 모달에서 답변 수정 (라디오 버튼 클릭)
function updateAnswerFromModalButton(questionName, value) {
    updateAnswerFromModal(questionName, value);
}

// 모달에서 체크박스 답변 수정
function updateAnswerFromModalCheckbox(questionName) {
    const testForm = document.getElementById('testForm');
    const checkboxInput = testForm ? testForm.querySelector(`input[name="${questionName}"][type="checkbox"]`) : null;
    
    if (checkboxInput) {
        checkboxInput.checked = !checkboxInput.checked;
        updateButtonStyle(checkboxInput);
        updateProgressBars();
        
        // 모달의 답변 표시 업데이트
        const modal = document.getElementById('answerReviewModal');
        const reviewItem = modal ? modal.querySelector(`input[name="${questionName}"][type="checkbox"]`)?.closest('.answer-review-item') : null;
        
        if (reviewItem) {
            const answerBadge = reviewItem.querySelector('.answer-review-answer-badge');
            if (answerBadge) {
                answerBadge.textContent = checkboxInput.checked ? '선택함' : '선택 안함';
                if (checkboxInput.checked) {
                    answerBadge.classList.remove('answer-not-selected');
                } else {
                    answerBadge.classList.add('answer-not-selected');
                }
            }
            
            // 모달 내부 버튼 스타일 업데이트
            const modalButton = reviewItem.querySelector('.answer-review-btn');
            if (modalButton) {
                if (checkboxInput.checked) {
                    modalButton.classList.add('selected');
                } else {
                    modalButton.classList.remove('selected');
                }
                const modalCheckbox = modalButton.querySelector('input[type="checkbox"]');
                if (modalCheckbox) {
                    modalCheckbox.checked = checkboxInput.checked;
                }
                const modalSpan = modalButton.querySelector('span');
                if (modalSpan) {
                    modalSpan.textContent = checkboxInput.checked ? '선택함' : '선택 안함';
                }
            }
        }
    }
}

// 모달에서 답변 수정
function updateAnswerFromModal(questionName, value) {
    // 치매 질문은 팝업( dementiaModal )에 있음
    if (questionName === 'q_dementia') {
        const dementiaRadio = document.querySelector(`input[name="q_dementia"][value="${value}"]`);
        if (dementiaRadio) {
            dementiaRadio.checked = true;
            if (typeof updateDementiaModalStyle === 'function') updateDementiaModalStyle(dementiaRadio);
            const modal = document.getElementById('answerReviewModal');
            const reviewItem = modal ? modal.querySelector(`input[name="modal_q_dementia"][value="${value}"]`)?.closest('.answer-review-item') : null;
            if (reviewItem) {
                const answerBadge = reviewItem.querySelector('.answer-review-answer-badge');
                const answerText = value === 'yes' ? '예' : '아니오';
                if (answerBadge) {
                    answerBadge.textContent = answerText;
                    answerBadge.classList.remove('answer-not-selected');
                }
                const modalButtons = reviewItem.querySelectorAll('.answer-review-btn');
                modalButtons.forEach(btn => {
                    btn.classList.remove('selected');
                    const modalInput = btn.querySelector('input[type="radio"]');
                    if (modalInput && modalInput.value === value) {
                        btn.classList.add('selected');
                        modalInput.checked = true;
                    } else {
                        modalInput.checked = false;
                    }
                });
            }
        }
        return;
    }
    
    // 실제 폼의 라디오 버튼 찾기 (모달 내부가 아닌 실제 폼)
    const testForm = document.getElementById('testForm');
    const radioInput = testForm ? testForm.querySelector(`input[name="${questionName}"][value="${value}"]`) : null;
    
    if (radioInput) {
        radioInput.checked = true;
        updateButtonStyle(radioInput);
        
        // 프로그레스 바 업데이트
        updateProgressBars();
        
        // 모달의 답변 표시 업데이트
        const modal = document.getElementById('answerReviewModal');
        const reviewItem = modal ? modal.querySelector(`input[name="modal_${questionName}"][value="${value}"]`)?.closest('.answer-review-item') : null;
        
        if (reviewItem) {
            const answerBadge = reviewItem.querySelector('.answer-review-answer-badge');
            const answerLabel = radioInput.closest('.answer-btn');
            const answerText = answerLabel ? answerLabel.querySelector('span').textContent : '선택 안함';
            
            if (answerBadge) {
                answerBadge.textContent = answerText;
                answerBadge.classList.remove('answer-not-selected');
            }
            
            // 모달 내부 버튼 스타일 업데이트
            const modalButtons = reviewItem.querySelectorAll('.answer-review-btn');
            modalButtons.forEach(btn => {
                btn.classList.remove('selected');
                const modalInput = btn.querySelector('input[type="radio"]');
                if (modalInput && modalInput.value === value) {
                    btn.classList.add('selected');
                    modalInput.checked = true;
                } else {
                    modalInput.checked = false;
                }
            });
        }
    } else if (value === '') {
        // 선택 안함으로 변경 - 실제 폼의 라디오 버튼들
        const testForm = document.getElementById('testForm');
        const allRadios = testForm ? testForm.querySelectorAll(`input[name="${questionName}"]`) : [];
        allRadios.forEach(radio => {
            radio.checked = false;
        });
        
        // 버튼 스타일 제거
        const questionItem = testForm ? testForm.querySelector(`input[name="${questionName}"]`)?.closest('.question-item') : null;
        if (questionItem) {
            questionItem.querySelectorAll('.answer-btn').forEach(btn => {
                btn.classList.remove('selected');
            });
        }
        
        // 프로그레스 바 업데이트
        updateProgressBars();
        
        // 모달의 답변 표시 업데이트
        const modal = document.getElementById('answerReviewModal');
        const reviewItem = modal ? modal.querySelector(`input[name="modal_${questionName}"]`)?.closest('.answer-review-item') : null;
        
        if (reviewItem) {
            const answerBadge = reviewItem.querySelector('.answer-review-answer-badge');
            if (answerBadge) {
                answerBadge.textContent = '선택 안함';
                answerBadge.classList.add('answer-not-selected');
            }
            
            // 모달 내부 버튼 스타일 제거
            const modalButtons = reviewItem.querySelectorAll('.answer-review-btn');
            modalButtons.forEach(btn => {
                btn.classList.remove('selected');
                btn.querySelector('input[type="radio"]').checked = false;
            });
        }
    }
}

// 모달에서 특정 질문 클릭 시 해당 질문으로 이동
function goToQuestion(sectionNum, questionText) {
    // 모달 닫기
    closeAnswerReview();
    
    // 결과 영역 숨기기
    const resultsDiv = document.getElementById('results');
    if (resultsDiv) {
        resultsDiv.style.display = 'none';
    }
    
    // body에서 results-view 클래스 제거
    document.body.classList.remove('results-view');
    
    // 헤더와 네비게이션, 질문 영역 다시 표시
    const headerWrapper = document.querySelector('.header-wrapper');
    const testForm = document.getElementById('testForm');
    if (headerWrapper) headerWrapper.style.display = 'block';
    if (testForm) testForm.style.display = 'block';
    
    // 해당 섹션으로 이동
    showSection(sectionNum);
    
    // 질문 찾기
    setTimeout(() => {
        const section = document.getElementById(`section${sectionNum}`);
        if (!section) return;
        
        const questions = section.querySelectorAll('.question-item');
        
        let targetQuestion = null;
        questions.forEach(question => {
            const qText = question.querySelector('.question-text').textContent.trim();
            if (qText === questionText.trim()) {
                targetQuestion = question;
            }
        });
        
        if (targetQuestion) {
            // 질문이 있는 페이지로 이동
            const questionPage = parseInt(targetQuestion.getAttribute('data-page')) || 1;
            showPage(questionPage);
            
            // 질문으로 스크롤
            setTimeout(() => {
                scrollToQuestion(targetQuestion);
                
                // 질문 강조 표시
                targetQuestion.style.border = '3px solid #28a745';
                targetQuestion.style.boxShadow = '0 0 15px rgba(40, 167, 69, 0.3)';
                setTimeout(() => {
                    targetQuestion.style.border = '';
                    targetQuestion.style.boxShadow = '';
                }, 2000);
            }, 300);
        }
    }, 300);
}


// 모든 답변 초기화 (새로고침)
function resetAllAnswers() {
    if (confirm('모든 선택한 답변을 초기화하고 처음부터 다시 시작하시겠습니까?')) {
        // 모든 입력 및 버튼 스타일 초기화
        document.querySelectorAll('input[type="radio"]').forEach(radio => radio.checked = false);
        document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => checkbox.checked = false);
        document.querySelectorAll('.answer-btn').forEach(btn => btn.classList.remove('selected'));
        
        // 모든 섹션을 첫 페이지로 초기화
        for (let i = 1; i <= totalSections; i++) {
            currentPage[i] = 1;
        }
        
        // 결과 영역 숨기기, 테스트 영역 표시
        const resultsDiv = document.getElementById('results');
        if (resultsDiv) {
            resultsDiv.style.display = 'none';
        }
        document.body.classList.remove('results-view');
        
        const headerWrapper = document.querySelector('.header-wrapper');
        const testForm = document.getElementById('testForm');
        if (headerWrapper) headerWrapper.style.display = 'block';
        if (testForm) testForm.style.display = 'block';
        
        // 첫 번째 섹션으로 이동
        showSection(1);
        showPage(1);
        updateProgressBars();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

// 모바일 여부 (클립보드 API가 불안정한 환경)
function isMobileOrClipboardUnreliable() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
        || window.innerWidth <= 768;
}

// 카카오 채널 채팅 열기 (점수/등급 전달)
function openKakaoChat() {
    let chatMessage = '';
    if (lastResultsForKakao) {
        const score = lastResultsForKakao.serviceTotal % 1 === 0
            ? lastResultsForKakao.serviceTotal.toString()
            : lastResultsForKakao.serviceTotal.toFixed(1);
        chatMessage = `[요양등급 테스트 결과]\n총 점수: ${score}점\n예상등급: ${lastResultsForKakao.grade}`;
    }
    if (isMobileOrClipboardUnreliable() && chatMessage) {
        showKakaoResultModal(chatMessage);
    } else if (chatMessage && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(chatMessage)
            .then(() => { showKakaoCopyToast(); openKakaoChatWindow(); })
            .catch(() => { showKakaoResultModal(chatMessage); });
    } else if (chatMessage) {
        showKakaoResultModal(chatMessage);
    } else {
        openKakaoChatWindow();
    }
}

// 모바일용: 점수/등급 모달 (복사 + 채팅 열기)
function showKakaoResultModal(chatMessage) {
    const existing = document.getElementById('kakaoResultModal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.id = 'kakaoResultModal';
    modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:99999;padding:20px;box-sizing:border-box;';
    modal.innerHTML = `
        <div style="background:white;border-radius:12px;max-width:400px;width:100%;padding:24px;box-shadow:0 4px 24px rgba(0,0,0,0.2);position:relative;">
            <button type="button" onclick="closeKakaoResultModal()" style="position:absolute;top:16px;right:16px;width:32px;height:32px;padding:0;border:none;background:transparent;font-size:24px;line-height:1;color:#999;cursor:pointer;">&times;</button>
            <h3 style="margin:0 0 16px 0;font-size:18px;">카카오톡 상담</h3>
            <p style="margin:0 0 12px 0;font-size:14px;color:#666;text-align:center;">아래 내용을 복사한 뒤<br>채팅창에 붙여넣기 해주세요.</p>
            <textarea id="kakaoResultText" readonly style="width:100%;height:100px;padding:12px;border:1px solid #dee2e6;border-radius:8px;font-size:14px;resize:none;box-sizing:border-box;text-align:center;"></textarea>
            <div style="margin-top:20px;display:flex;gap:12px;">
                <button type="button" onclick="copyKakaoResultAndClose(true)" style="flex:1;padding:12px 20px;font-size:16px;font-weight:bold;border:none;border-radius:8px;background:#28a745;color:white;cursor:pointer;">복사 후<br> 채팅 열기</button>
                <button type="button" onclick="copyKakaoResultAndClose(false)" style="flex:1;padding:12px 20px;font-size:16px;font-weight:bold;border:2px solid #dee2e6;border-radius:8px;background:white;color:#333;cursor:pointer;">복사하기</button>
            </div>
        </div>`;
    document.body.appendChild(modal);
    const ta = document.getElementById('kakaoResultText');
    if (ta) ta.value = chatMessage;
    modal.addEventListener('click', e => { if (e.target === modal) closeKakaoResultModal(); });
}

function copyKakaoResultAndClose(openChat) {
    const textarea = document.getElementById('kakaoResultText');
    if (!textarea) return;
    const text = textarea.value;
    const done = (ok) => {
        if (ok) showKakaoCopyToast();
        if (openChat) openKakaoChatWindow();
    };
    const fallbackCopy = () => {
        textarea.focus();
        textarea.select();
        textarea.setSelectionRange(0, 99999);
        try {
            const ok = document.execCommand('copy');
            done(ok);
        } catch (e) { done(false); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => done(true)).catch(fallbackCopy);
    } else {
        fallbackCopy();
    }
    closeKakaoResultModal();
}

function closeKakaoResultModal() {
    const m = document.getElementById('kakaoResultModal');
    if (m) m.remove();
}

function openKakaoChatWindow() {
    if (window.Kakao && window.Kakao.Channel && window.Kakao.Channel.chat) {
        window.Kakao.Channel.chat({ channelPublicId: '_kExnxan' });
    } else {
        window.open('https://pf.kakao.com/_kExnxan/chat', '_blank');
    }
}

function showKakaoCopyToast() {
    const existing = document.querySelector('.kakao-copy-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'kakao-copy-toast';
    toast.innerHTML = '점수와 등급이 복사되었습니다.<br>채팅창에 붙여넣기(Ctrl+V) 해주세요.';
    toast.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#333;color:white;padding:14px 24px;border-radius:10px;font-size:14px;text-align:center;z-index:99999;box-shadow:0 4px 16px rgba(0,0,0,0.3);';
    document.body.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 3500);
}

// 테스트 다시 시작 (모든 답변 초기화)
function restartTest() {
    // 모든 입력 및 버튼 스타일 초기화
    document.querySelectorAll('input[type="radio"]').forEach(radio => radio.checked = false);
    document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => checkbox.checked = false);
    document.querySelectorAll('.answer-btn').forEach(btn => btn.classList.remove('selected'));
    
    lastUnansweredScrollIndex = {};
    // 모든 섹션을 첫 페이지로 초기화
    for (let i = 1; i <= totalSections; i++) {
        currentPage[i] = 1;
    }
    
    // 결과 영역 숨기기, 테스트 영역 표시
    const resultsDiv = document.getElementById('results');
    resultsDiv.style.display = 'none';
    document.body.classList.remove('results-view');
    
    const headerWrapper = document.querySelector('.header-wrapper');
    const testForm = document.getElementById('testForm');
    if (headerWrapper) headerWrapper.style.display = 'block';
    if (testForm) testForm.style.display = 'block';
    
    // 첫 번째 섹션으로 이동
    showSection(1);
    showPage(1);
    updateProgressBars();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 답변 선택 후 다음 질문으로 자동 이동 및 스크롤
function moveToNextQuestion(input) {
    const currentQuestionItem = input.closest('.question-item');
    const currentSection = currentQuestionItem.closest('.section-content');
    const allQuestions = Array.from(currentSection.querySelectorAll('.question-item'));
    
    // 현재 질문의 인덱스 찾기
    const currentIndex = allQuestions.indexOf(currentQuestionItem);
    
    if (currentIndex >= 0 && currentIndex < allQuestions.length - 1) {
        // 다음 질문 찾기
        const nextQuestion = allQuestions[currentIndex + 1];
        const nextPageNum = parseInt(nextQuestion.getAttribute('data-page'));
        const sectionNum = parseInt(currentSection.id.replace('section', ''));
        const currentPageNum = currentPage[sectionNum] || 1;
        
        // 다음 질문이 다른 페이지에 있으면 페이지 이동
        if (nextPageNum !== currentPageNum) {
            showPage(nextPageNum);
            // 페이지 변경 후 다음 질문으로 스크롤
            setTimeout(() => {
                scrollToQuestion(nextQuestion);
            }, 300);
        } else {
            // 같은 페이지 내에서 다음 질문으로 스크롤
            scrollToQuestion(nextQuestion);
        }
    } else {
        // 마지막 질문이면 다음 페이지 또는 다음 섹션으로
        const sectionNum = parseInt(currentSection.id.replace('section', ''));
        const questionsPerPage = getQuestionsPerPage(sectionNum);
        const allQuestionsInSection = currentSection.querySelectorAll('.question-item');
        const totalPages = Math.ceil(allQuestionsInSection.length / questionsPerPage);
        const currentPageNum = currentPage[sectionNum] || 1;
        
        if (currentPageNum < totalPages) {
            showPage(currentPageNum + 1);
            // 다음 페이지의 첫 질문으로 스크롤
            setTimeout(() => {
                const nextPageQuestions = Array.from(currentSection.querySelectorAll('.question-item[data-page="' + (currentPageNum + 1) + '"]'));
                if (nextPageQuestions.length > 0) {
                    scrollToQuestion(nextPageQuestions[0]);
                }
            }, 300);
        } else if (sectionNum < totalSections) {
            showSection(sectionNum + 1);
            // 다음 섹션의 첫 질문으로 스크롤
            setTimeout(() => {
                const nextSection = document.getElementById(`section${sectionNum + 1}`);
                if (nextSection) {
                    const firstQuestion = nextSection.querySelector('.question-item');
                    if (firstQuestion) {
                        scrollToQuestion(firstQuestion);
                    }
                }
            }, 300);
        } else {
            // 마지막 질문이면 하단 버튼으로 스크롤
            const bottomActions = document.querySelector('.bottom-actions');
            if (bottomActions) {
                setTimeout(() => {
                    bottomActions.scrollIntoView({ behavior: 'smooth', block: 'end' });
                }, 300);
            }
        }
    }
}

// 특정 질문으로 부드럽게 스크롤 (전체 페이지 스크롤 사용, 모바일 호환)
function scrollToQuestion(questionElement) {
    if (!questionElement) return;
    
    // 모바일에서도 안정적으로 작동하도록 scrollIntoView 사용
    const headerWrapper = document.querySelector('.header-wrapper');
    const headerHeight = headerWrapper ? headerWrapper.offsetHeight : 0;
    
    // 질문 요소로 스크롤 (헤더 높이만큼 여백 고려)
    questionElement.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start',
        inline: 'nearest'
    });
    
    // 헤더 높이만큼 추가 스크롤 조정
    setTimeout(() => {
        window.scrollBy({
            top: -headerHeight - 20,
            behavior: 'smooth'
        });
    }, 100);
}

// 다음 문항을 화면 정중앙에 위치하도록 스크롤 (신체기능, 재활용)
function scrollToQuestionCenter(questionElement) {
    if (!questionElement) return;
    questionElement.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center',
        inline: 'nearest'
    });
}

// 마지막 문항 선택 시 '다음으로'/'결과보기' 버튼이 보이도록 스크롤
function scrollToBottomActions() {
    const bottomActions = document.querySelector('.bottom-actions');
    if (bottomActions) {
        bottomActions.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'end',
            inline: 'nearest'
        });
    }
}

// 요소를 화면 최상단에서 offsetPx 아래 위치하도록 스크롤 (인지기능·행동변화·간호처치용)
function scrollToElementNearTop(element, offsetPx) {
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const targetScrollY = window.scrollY + rect.top - offsetPx;
    window.scrollTo({ top: Math.max(0, targetScrollY), behavior: 'smooth' });
}


// 화면 크기에 맞춰 컨테이너 패딩만 조정 (전체 스크롤 사용으로 높이 제한 제거)
function adjustLayoutForScreenSize() {
    const container = document.querySelector('.container');
    if (!container) return;
    
    const windowWidth = window.innerWidth;
    
    // 작은 화면 대응 (패딩만 조정)
    if (windowWidth < 768) {
        container.style.padding = '20px';
        container.style.margin = '10px auto';
    } else {
        container.style.padding = '40px';
        container.style.margin = '20px auto';
    }
}

// 리사이즈 이벤트 리스너 설정 (디바운싱 적용)
function setupResizeListener() {
    adjustLayoutForScreenSize();
    
    // 리사이즈 시 조정 (디바운싱으로 성능 최적화)
    let resizeTimer;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(adjustLayoutForScreenSize, 150);
    });
}

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', function() {
    initializeQuestionIds(); // 질문 ID 부여
    initializePages(); // 질문 페이지 그룹화
    
    // 버튼 이벤트 리스너 연결 (btn-next는 HTML onclick 사용)
    const submitBtn = document.querySelector('.btn-submit');
    if (submitBtn) {
        submitBtn.addEventListener('click', function(e) {
            e.preventDefault();
            calculateResults();
        });
    }
    
    showSection(1); // 첫 섹션 표시
    updateButtons(); // 버튼 상태 업데이트
    updateProgressBars(); // 진행률 바 초기화
    setupResizeListener(); // 리사이즈 리스너 설정
});

// 질문 아이템에 고유 ID 부여 (goToQuestion에서 사용)
function initializeQuestionIds() {
    const sections = document.querySelectorAll('.section-content');
    let questionNumber = 1;
    sections.forEach(section => {
        const questions = section.querySelectorAll('.question-item');
        questions.forEach(question => {
            if (!question.id) {
                question.id = `q${questionNumber}`;
                questionNumber++;
            }
        });
    });
}
