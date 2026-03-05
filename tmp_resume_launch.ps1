Set-Location 'C:\Users\zzz13\Desktop\simpleavoid_nocnn_150k'
$env:PYTHONPATH='scripts'
$env:KMP_DUPLICATE_LIB_OK='TRUE'
conda run -n airsim_project python scripts/start_train_ui_with_config.py --config train_config_ui_100k.ini *>> 'C:\Users\zzz13\Desktop\simpleavoid_nocnn_150k\logs\resume_run_20260302_173631.log'
