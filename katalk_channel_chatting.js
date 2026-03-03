/* 홈페이지에 카카오톡 채널채팅 코드를 주가하는 방법에 관한 내용
먼저 카카오 비즈니스 채널 공개 ID는 아래와 같음.
https://pf.kakao.com/ch/_kExnxan
*/

// 카카오톡 채널 채팅 추가 : 일단 환경이 PC인지 모바일인지에 따라서 <div>에 들어가는 data-shape="pc" data-shape="mobile" 이것만 다른데 어떤 차이가 있는지를 모르겠음.
// 카카오톡 채널 채팅 추가는 채팅 전용 코드 조각만 추가하는 방법과 이미 SDK를 사용하고 있는 경우 등 2가지가 있는데, 홈페이지 자체에 SDK를 사용하고 있지 않으므로 채팅 전용 코드 조각만 추가하는 방법을 사용하면 될 듯.

// 채팅 전용 코드 조각만 추가시, 아래의 1과 2를 추가하세요.
// 1. 아래의 코드를 페이지에 삽입하세요. <body></body> 태그 뒤에 추가하는 것을 권장합니다.

<script>
  window.kakaoAsyncInit = function() {
    Kakao.Channel.createChatButton({
      container: '#kakao-talk-channel-chat-button',
    });
  };

  (function(d, s, id) {
    var js, fjs = d.getElementsByTagName(s)[0];
    if (d.getElementById(id)) return;
    js = d.createElement(s); js.id = id;
    js.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.channel.min.js';
    js.integrity = 'sha384-8oNFBbAHWVovcMLgR+mLbxqwoucixezSAzniBcjnEoumhfIbMIg4DrVsoiPEtlnt';
    js.crossOrigin = 'anonymous';
    fjs.parentNode.insertBefore(js, fjs);
  })(document, 'script', 'kakao-js-sdk');
</script>


// 2. 버튼을 표시할 위치에 다음 코드를 삽입하세요.

<div
  id="kakao-talk-channel-chat-button"
  data-channel-public-id="_kExnxan"
  data-title="consult"		// 버튼 제목으로 버튼 속 안내글이 '톡상담'은 data-title="consult", '톡문의'는 data-title="question"
  data-size="small"			// 버튼 크기 data-size="small" data-size="large" 중 선택
  data-color="yellow"		// 버튼 색상 카톡 말풍선이 노란색은 data-color="yellow", 모노는 data-color="mono"
  data-shape="pc"			// 만약 환경이 모바일이면 data-shape="mobile"
  data-support-multiple-densities="true"
></div>


// 만약 이미 웹사이트에서 SDK를 사용하고 있는 경우, 다음과 같이 카카오톡 채널 추가 버튼을 추가할 수 있습니다.

<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta
      name="viewport"
      content="user-scalable=no, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, width=device-width"
    />
    <title>
      Kakao Talk Channel Create Chat Button Demo - Kakao JavaScript SDK
    </title>
    <script src="https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js"
      integrity="sha384-DKYJZ8NLiK8MN4/C5P2dtSmLQ4KwPaoqAfyA/DfmEc1VDxu4yyC7wy6K1Hs90nka" crossorigin="anonymous"></script>
  </head>
  <body>
    <div id="kakao-talk-channel-chat-button"></div>
    <script type="text/javascript">
      // 사용할 앱의 JavaScript 키를 설정해 주세요.
      Kakao.init('c089c8172def97eb00c07217cae17495');
      // 채널 1:1 채팅 버튼을 생성합니다.
      Kakao.Channel.createChatButton({
        container: '#kakao-talk-channel-chat-button',
        channelPublicId: '_kExnxan',
        title: 'question',
        size: 'large',
        color: 'mono',
        shape: 'mobile',
        supportMultipleDensities: true,
      });
    </script>
  </body>
</html>
